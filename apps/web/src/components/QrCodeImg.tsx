import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Generates a real scannable QR code PNG data URL purely client-side.
 * Uses <img> instead of dangerouslySetInnerHTML so it is 100% XSS-safe and CSP-compliant.
 */
export function QrCodeImg({ value, size = 148, alt = 'QR code' }: { value: string; size?: number; alt?: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, { width: size, margin: 1, color: { dark: '#1F5127', light: '#FFFFFF' } })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-mm-border bg-mm-bg text-[11px] text-mm-muted"
        style={{ width: size, height: size }}
      >
        QR loading…
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      className="rounded-lg border border-mm-border bg-white p-1"
    />
  );
}
