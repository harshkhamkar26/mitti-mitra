import { Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { db, type ChatMessageRecord } from '../lib/db';
import { apiFetch } from '../lib/api';
import { answerWithLocalRag } from '../lib/localRag';
import { BaburaoAvatar, type BaburaoState } from '../components/BaburaoAvatar';
import { MicButton } from '../components/MicButton';
import { SpeakerButton } from '../components/SpeakerButton';

const QUICK_PROMPTS = [
  'How do I collect a soil sample?',
  'When should I skip spraying due to wind?',
  'What are the Soil Health Card limits for NPK?',
  'Which government schemes help farmers?',
  'What is my current weather?',
  'Tell me about my farm',
];

export function BaburaoPage() {
  const { t, i18n } = useTranslation();
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [babuState, setBabuState] = useState<BaburaoState>('idle');

  const loadChats = async () => {
    const list = await db.chats.orderBy('createdAt').toArray();
    setMessages(list);
  };

  useEffect(() => {
    loadChats();
  }, []);

  const clearChats = async () => {
    await db.chats.clear();
    setMessages([]);
  };

  const sendMessage = async (textRaw: string) => {
    const text = textRaw.trim();
    if (!text) return;
    setInput('');

    const userMsg: ChatMessageRecord = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    await db.chats.put(userMsg);
    setMessages((prev) => [...prev, userMsg]);

    const farm = await db.farms.toCollection().first();
    const field = await db.fields.toCollection().first();
    const weather = await db.weatherCache.toCollection().first();
    const soilCount = await db.soilReports.count();

    const contextFacts = {
      farmName: farm?.name,
      district: farm?.district,
      state: farm?.state,
      acres: field?.areaAcres,
      soilType: field?.soilType,
      tempC: weather?.current?.tempC,
      rainProbPct: weather?.daily[0]?.precipProbPct,
      hasSoilReport: soilCount > 0,
    };

    setBabuState('thinking');

    // If online, try backend API first (returns Gemini response if configured server-side)
    let reply: ChatMessageRecord | null = null;
    if (navigator.onLine) {
      const contextSummary = farm
        ? `Farm: ${farm.name} (${farm.district}, ${farm.state}). Field: ${field?.areaAcres ?? 'unknown'} acre, soil=${field?.soilType ?? 'unknown'}, water=${field?.waterAvailability ?? 'unknown'}.`
        : '';
      const res = await apiFetch<{
        status: string;
        text: string;
        demo?: boolean;
        citations?: Array<{ id: string; title: string; sourceName: string; sourceUrl: string }>;
      }>('/api/baburao/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: i18n.language,
          contextSummary,
        }),
      });
      if (res.ok && res.data?.text) {
        reply = {
          id: `b_${Date.now() + 1}`,
          role: 'baburao',
          text: res.data.text,
          demo: res.data.demo,
          citations: res.data.citations,
          createdAt: new Date().toISOString(),
        };
      }
    }

    // Seamless verified local RAG fallback (works offline AND on static Vercel deploy!)
    if (!reply) {
      const local = answerWithLocalRag(text, contextFacts);
      reply = {
        id: `b_${Date.now() + 1}`,
        role: 'baburao',
        text: local.text,
        citations: local.citations,
        createdAt: new Date().toISOString(),
      };
    }

    setBabuState('idle');
    await db.chats.put(reply);
    setMessages((prev) => [...prev, reply]);
  };

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mm-border bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <BaburaoAvatar state={babuState} size={76} />
          <div>
            <h1 className="text-xl font-bold text-mm-primary">Baburao</h1>
            <p className="text-sm text-mm-muted">
              Answers from verified official reference notes &amp; your saved farm/weather data (plus live Gemini when backend API is connected).
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clearChats}
            className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-mm-border px-3 py-1.5 text-xs font-semibold text-mm-muted hover:text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Clear chat
          </button>
        )}
      </section>

      {/* Quick prompt chips always accessible */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="tap-target rounded-full border border-mm-border bg-white px-3 py-1.5 text-left text-xs font-semibold text-mm-primary hover:bg-mm-leaf-soft"
          >
            {q}
          </button>
        ))}
      </div>

      <div
        role="log"
        aria-live="polite"
        className="space-y-3 rounded-2xl border border-mm-border bg-white p-4 min-h-[260px]"
      >
        {messages.length === 0 && (
          <p className="text-sm text-mm-muted">
            Tap any quick question above, type below, or use the microphone button to ask Baburao.
          </p>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-mm-saffron-soft text-mm-ink rounded-br-sm'
                  : 'bg-mm-leaf-soft/70 text-mm-ink rounded-bl-sm border border-mm-leaf/30'
              }`}
            >
              {m.demo && (
                <span className="mb-1 inline-block rounded bg-amber-300 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                  DEMO DATA
                </span>
              )}
              <p>{m.text}</p>
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 border-t border-mm-border/60 pt-1.5 text-xs text-mm-muted">
                  Sources:{' '}
                  {m.citations.map((c, idx) => (
                    <span key={c.id}>
                      {idx > 0 ? ', ' : ''}
                      <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="underline text-mm-primary">
                        {c.sourceName}
                      </a>
                    </span>
                  ))}
                </div>
              )}
              {m.role === 'baburao' && (
                <div className="mt-2">
                  <SpeakerButton text={m.text} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Voice-first composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-end gap-2"
      >
        <MicButton
          onTranscript={(txt) => {
            setBabuState('idle');
            sendMessage(txt);
          }}
        />
        <div className="flex-1">
          <label htmlFor="baburao-input" className="sr-only">
            Ask Baburao a question
          </label>
          <input
            id="baburao-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or tap mic to ask Baburao…"
            className="tap-target w-full rounded-xl border border-mm-border bg-white px-4 py-3 text-base"
          />
        </div>
        <button
          type="submit"
          aria-label="Send message"
          className="tap-target inline-flex h-12 w-12 items-center justify-center rounded-xl bg-mm-primary text-white hover:bg-mm-primary-hover"
        >
          <Send className="h-5 w-5" aria-hidden />
        </button>
      </form>
      <p className="text-xs text-mm-muted">{t('voicePrivacyNote')}</p>
    </div>
  );
}
