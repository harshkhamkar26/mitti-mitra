import { CheckCircle2, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildActionPlan, parseVoiceTransaction, type VoiceTransactionDraft } from '@mitti-mitra/agri-core';
import { db, type ChatMessageRecord } from '../lib/db';
import { apiFetch } from '../lib/api';
import { answerWithLocalRag } from '../lib/localRag';
import { BaburaoAvatar, type BaburaoState } from '../components/BaburaoAvatar';
import { MicButton } from '../components/MicButton';
import { SpeakerButton } from '../components/SpeakerButton';

const QUICK_PROMPTS = [
  'What should I do today?',
  'आज मी दोन गुंठे शेतामध्ये खत टाकलं आणि त्यासाठी ८५० रुपये खर्च झाले.',
  'How do I collect a soil sample?',
  'When should I skip spraying due to wind?',
  'Which government schemes help farmers?',
  'What is my current weather?',
];

export function BaburaoPage() {
  const { t, i18n } = useTranslation();
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [babuState, setBabuState] = useState<BaburaoState>('idle');
  const [txDraft, setTxDraft] = useState<VoiceTransactionDraft | null>(null);
  const [txSaved, setTxSaved] = useState<string | null>(null);

  const confirmVoiceTx = async () => {
    if (!txDraft || txDraft.amountInr === null) return;
    const today = new Date().toISOString().slice(0, 10);
    await db.ledger.put({
      id: `led_voice_${Date.now()}`,
      type: txDraft.type,
      category: txDraft.category,
      amountInr: txDraft.amountInr,
      note: txDraft.originalTranscript,
      occurredOn: today,
    });
    await db.activities.put({
      id: `act_voice_${Date.now()}`,
      activityType: txDraft.category === 'fertilizer' ? 'fertilizer' : txDraft.category === 'irrigation' ? 'irrigation' : txDraft.category === 'pesticide' ? 'spray' : 'observation',
      title: `${txDraft.activitySummary} (₹${txDraft.amountInr})`,
      details: txDraft.originalTranscript,
      occurredOn: today,
      createdAt: new Date().toISOString(),
    });
    setTxSaved(`Saved ₹${txDraft.amountInr} (${txDraft.category}) to Ledger & Farm History.`);
    setTxDraft(null);
  };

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
    setTxSaved(null);

    // Baburao connects directly to the deterministic Action Planner for daily priorities
    const qLower = text.toLowerCase();
    if (qLower.includes('what should i do today') || qLower.includes('आज काय करायचे') || qLower.includes('आज क्या करें')) {
      const farm = await db.farms.toCollection().first();
      const plots = await db.fields.toArray();
      const soilReports = await db.soilReports.toArray();
      const weather = await db.weatherCache.toCollection().first();
      const tasks = await db.tasks.toArray();
      const ledgerCount = await db.ledger.count();
      const plan = buildActionPlan({
        farmId: farm?.id ?? 'default',
        plots: plots.map((p) => ({
          id: p.id,
          name: p.name,
          soilType: p.soilType,
          currentCropId: p.currentCropId,
          sowingDate: p.sowingDate,
          hasSoilTest: soilReports.some((s) => s.fieldId === p.id && s.sourceKind !== 'estimate'),
        })),
        weatherForecast: weather?.daily,
        weatherFetchedAt: weather?.fetchedAt ?? null,
        weatherSource: weather?.source ?? null,
        userTasks: tasks.map((tk) => ({ id: tk.id, title: tk.title, dueDate: tk.dueDate, done: tk.done, note: tk.note })),
        hasLedgerEntries: ledgerCount > 0,
      });
      const top = plan.actions.filter((a) => a.status === 'pending').slice(0, 3);
      const summary = top.length > 0
        ? top.map((a, i) => `${i + 1}. [${a.priority.toUpperCase()}] ${a.title} — ${a.description}`).join('\n')
        : 'No pending actions right now.';
      const userMsg: ChatMessageRecord = { id: `u_${Date.now()}`, role: 'user', text, createdAt: new Date().toISOString() };
      const botMsg: ChatMessageRecord = {
        id: `b_${Date.now() + 1}`,
        role: 'baburao',
        text: `Here are your top priorities from the deterministic Action Planner (rule v${plan.ruleVersion}):\n\n${summary}\n\nOpen the Action Planner tab to inspect full evidence, formulas, and abstentions.`,
        createdAt: new Date().toISOString(),
      };
      await db.chats.bulkPut([userMsg, botMsg]);
      setMessages((prev) => [...prev, userMsg, botMsg]);
      return;
    }

    // Baburao Voice Intelligence 2.0: detect Marathi/Hindi/English transaction or diary entry
    const parsedTx = parseVoiceTransaction(text);
    if (parsedTx.intent === 'transaction' && parsedTx.amountInr !== null) {
      setTxDraft(parsedTx);
      const userMsg: ChatMessageRecord = {
        id: `u_${Date.now()}`,
        role: 'user',
        text,
        createdAt: new Date().toISOString(),
      };
      const botMsg: ChatMessageRecord = {
        id: `b_${Date.now() + 1}`,
        role: 'baburao',
        text: `I understood a ${parsedTx.type} of ₹${parsedTx.amountInr} (${parsedTx.activitySummary}${parsedTx.areaValue && parsedTx.areaUnit ? `, ${parsedTx.areaValue} ${parsedTx.areaUnit}` : ''}). Please confirm in the box below before I save it to your Ledger.`,
        createdAt: new Date().toISOString(),
      };
      await db.chats.bulkPut([userMsg, botMsg]);
      setMessages((prev) => [...prev, userMsg, botMsg]);
      return;
    }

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

      {/* Voice Transaction Confirmation Card */}
      {txDraft && (
        <section className="rounded-2xl border-2 border-mm-primary bg-mm-leaf-soft/60 p-4 space-y-2 text-sm">
          <h2 className="font-bold text-mm-primary">Confirm Voice Transaction (not saved yet)</h2>
          <p className="text-xs text-mm-muted">Original: &ldquo;{txDraft.originalTranscript}&rdquo;</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
            <div className="rounded bg-white p-2"><span className="text-mm-muted block">Amount</span><strong>₹{txDraft.amountInr}</strong></div>
            <div className="rounded bg-white p-2"><span className="text-mm-muted block">Category</span><strong className="capitalize">{txDraft.category}</strong></div>
            <div className="rounded bg-white p-2"><span className="text-mm-muted block">Area</span><strong>{txDraft.areaValue && txDraft.areaUnit ? `${txDraft.areaValue} ${txDraft.areaUnit}` : '—'}</strong></div>
            <div className="rounded bg-white p-2"><span className="text-mm-muted block">Confidence</span><strong className="capitalize">{txDraft.confidence}</strong></div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={confirmVoiceTx} className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-mm-primary px-4 py-2 text-xs font-bold text-white">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Confirm &amp; Save to Ledger
            </button>
            <button type="button" onClick={() => setTxDraft(null)} className="tap-target rounded-xl border border-mm-border bg-white px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
          </div>
        </section>
      )}
      {txSaved && <p className="rounded-lg bg-mm-leaf-soft px-3 py-2 text-sm font-semibold text-mm-primary">{txSaved}</p>}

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
