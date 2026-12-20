export type BaburaoState = 'idle' | 'listening' | 'thinking' | 'speaking';

export function BaburaoAvatar({
  state = 'idle',
  size = 88,
}: {
  state?: BaburaoState;
  size?: number;
}) {
  const cls =
    state === 'listening'
      ? 'baburao-listening'
      : state === 'thinking'
        ? 'baburao-thinking'
        : state === 'speaking'
          ? 'baburao-speaking'
          : '';

  return (
    <img
      src="/assets/baburao.webp"
      alt="Baburao, Mitti Mitra farming companion"
      width={size}
      height={size}
      className={`object-contain select-none ${cls}`}
      style={{ width: size, height: size }}
    />
  );
}
