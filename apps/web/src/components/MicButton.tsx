import { Mic, Square } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { startVoiceCapture } from '../lib/voice';

interface MicButtonProps {
  onTranscript: (text: string) => void;
  size?: 'md' | 'lg';
  className?: string;
}

export function MicButton({ onTranscript, size = 'md', className = '' }: MicButtonProps) {
  const { i18n, t } = useTranslation();
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const handleClick = () => {
    setError(null);
    if (listening && stopRef.current) {
      stopRef.current();
      setListening(false);
      return;
    }
    setListening(true);
    stopRef.current = startVoiceCapture(i18n.language, {
      onResult: (txt) => {
        onTranscript(txt);
      },
      onError: (msg) => {
        setError(msg);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
      },
    });
  };

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={handleClick}
        aria-label={listening ? t('stop') : t('speak')}
        className={`tap-target inline-flex items-center justify-center gap-2 rounded-full font-semibold text-white shadow-md transition ${
          listening
            ? 'bg-red-700 hover:bg-red-800'
            : 'bg-mm-saffron-dark hover:bg-[#9E4A06]'
        } ${size === 'lg' ? 'h-14 px-6 text-base' : 'h-12 w-12 px-0'} ${className}`}
      >
        {listening ? <Square className="h-5 w-5" aria-hidden /> : <Mic className="h-5 w-5" aria-hidden />}
        {size === 'lg' && <span>{listening ? t('listening') : t('speak')}</span>}
      </button>
      {error && <span className="max-w-[220px] text-center text-xs text-red-700">{error}</span>}
    </div>
  );
}
