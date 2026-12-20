import { Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { speakText, stopSpeaking } from '../lib/voice';

interface SpeakerButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export function SpeakerButton({ text, label, className = '' }: SpeakerButtonProps) {
  const { i18n, t } = useTranslation();
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const toggle = () => {
    setNotice(null);
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const res = speakText(text, i18n.language, () => setSpeaking(false));
    if (!res.ok) {
      setNotice(res.message ?? 'Voice unavailable.');
      return;
    }
    setSpeaking(true);
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        aria-label={speaking ? t('stop') : label ?? t('listen')}
        className={`tap-target inline-flex items-center gap-1.5 rounded-full border border-mm-border bg-white px-3 py-1.5 text-sm font-medium text-mm-primary hover:bg-mm-leaf-soft ${className}`}
      >
        {speaking ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}
        <span>{speaking ? t('stop') : label ?? t('listen')}</span>
      </button>
      {notice && <span className="text-xs text-mm-saffron-dark">{notice}</span>}
    </span>
  );
}
