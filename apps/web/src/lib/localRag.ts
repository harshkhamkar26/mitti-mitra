import ragData from '../../../../reference-data/rag-corpus.json';

export interface LocalCitation {
  id: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
}

export interface LocalRagReply {
  text: string;
  citations: LocalCitation[];
  matched: boolean;
}

interface RagChunk {
  id: string;
  topic: string;
  keywords: string[];
  title: string;
  content: string;
  sourceName: string;
  sourceUrl: string;
}

const CHUNKS: RagChunk[] = ragData.chunks as RagChunk[];

/**
 * Pure client-side retrieval over verified official reference notes.
 * Never fabricates soil readings, prices, or chemical doses.
 */
export function answerWithLocalRag(
  query: string,
  contextFacts?: {
    farmName?: string;
    district?: string;
    state?: string;
    acres?: number;
    soilType?: string;
    tempC?: number;
    rainProbPct?: number;
    hasSoilReport?: boolean;
  }
): LocalRagReply {
  const q = query.toLowerCase();
  const tokens = q.split(/[\s,?.!।]+/).filter((t) => t.length >= 2);

  // Check if user asks specifically about their own live farm/weather context
  const asksWeather =
    q.includes('weather') || q.includes('rain') || q.includes('temp') || q.includes('हवामान') || q.includes('पाऊस') || q.includes('मौसम') || q.includes('बारिश');
  if (asksWeather && contextFacts?.tempC !== undefined) {
    return {
      matched: true,
      text: `From your saved live Open-Meteo forecast for ${contextFacts.district ?? 'your farm'}: temperature is ${contextFacts.tempC}°C and rain chance today is ${contextFacts.rainProbPct ?? 0}%. Open the Weather tab for the full 7-day forecast and FAO-56 irrigation advice.`,
      citations: [
        {
          id: 'open-meteo',
          title: 'Open-Meteo Live Weather Forecast',
          sourceName: 'Open-Meteo',
          sourceUrl: 'https://open-meteo.com',
        },
      ],
    };
  }

  const asksFarm =
    q.includes('my farm') || q.includes('my field') || q.includes('माझे शेत') || q.includes('मेरा खेत');
  if (asksFarm && contextFacts?.farmName) {
    return {
      matched: true,
      text: `Your saved farm is ${contextFacts.farmName}${contextFacts.district ? ` (${contextFacts.district}, ${contextFacts.state ?? ''})` : ''}${contextFacts.acres ? `, field size ${contextFacts.acres} acre` : ''}${contextFacts.soilType ? `, soil type ${contextFacts.soilType.replace('_', ' ')}` : ''}. ${contextFacts.hasSoilReport ? 'You have a saved soil report on the Soil tab.' : 'No soil report saved yet — visit the Soil tab to enter a Soil Health Card or follow the no-test guide.'}`,
      citations: [],
    };
  }

  const scored = CHUNKS.map((chunk) => {
    let score = 0;
    for (const kw of chunk.keywords) {
      if (q.includes(kw.toLowerCase())) score += 4;
    }
    const hay = `${chunk.title} ${chunk.content}`.toLowerCase();
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 1;
    }
    return { chunk, score };
  })
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  if (scored.length === 0) {
    return {
      matched: false,
      text: "I'm currently running in offline/reference mode (no live AI server connected), and I don't have a verified reference note matching this exact question. Please use the Soil, Weather, Crops, Fertilizer, Ledger, or Market tabs — or call the free Kisan Call Centre at 1800-180-1551.",
      citations: [
        {
          id: 'kcc-escalation',
          title: 'Kisan Call Centre (Toll-Free)',
          sourceName: 'Kisan Call Centre / TNAU Agritech',
          sourceUrl: 'https://tnau.ac.in',
        },
      ],
    };
  }

  const best = scored[0].chunk;
  return {
    matched: true,
    text: `${best.title}\n\n${best.content}\n\n(Answered from local verified reference notes — live Gemini AI server is not connected.)`,
    citations: scored.map((s) => ({
      id: s.chunk.id,
      title: s.chunk.title,
      sourceName: s.chunk.sourceName,
      sourceUrl: s.chunk.sourceUrl,
    })),
  };
}
