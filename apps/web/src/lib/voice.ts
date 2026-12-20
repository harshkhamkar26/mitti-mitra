const LANG_BCP47: Record<string, string> = {
  mr: 'mr-IN',
  hi: 'hi-IN',
  en: 'en-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  bn: 'bn-IN',
};

export interface SpeakOutcome {
  ok: boolean;
  message?: string;
}

export function speakText(text: string, lang: string, onEnd?: () => void): SpeakOutcome {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      ok: false,
      message: 'Voice playback is not supported on this device. Tap to read instead.',
    };
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const target = LANG_BCP47[lang] ?? 'en-IN';
  const voices = synth.getVoices();
  const exact = voices.find((v) => v.lang.toLowerCase() === target.toLowerCase());
  const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
  const selected = exact ?? prefix ?? (lang === 'en' ? voices[0] : undefined);

  if (!selected && voices.length > 0 && lang !== 'en') {
    return {
      ok: false,
      message: `Voice not available for ${lang.toUpperCase()} on this phone. Tap to read instead.`,
    };
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = target;
  if (selected) utterance.voice = selected;
  utterance.rate = 0.92;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  synth.speak(utterance);
  return { ok: true };
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export function startVoiceCapture(
  lang: string,
  callbacks: {
    onResult: (transcript: string) => void;
    onError: (msg: string) => void;
    onEnd: () => void;
  }
): (() => void) | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onError('Voice input is not supported in this browser. Please type instead.');
    return null;
  }
  const rec = new Ctor();
  rec.lang = LANG_BCP47[lang] ?? 'en-IN';
  rec.continuous = false;
  rec.interimResults = false;
  rec.onresult = (e) => {
    const t = e.results?.[0]?.[0]?.transcript ?? '';
    if (t) callbacks.onResult(t);
  };
  rec.onerror = () => {
    callbacks.onError('Could not hear clearly. Please try again or type.');
  };
  rec.onend = () => callbacks.onEnd();
  rec.start();
  return () => rec.stop();
}
