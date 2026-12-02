// Linh vật "Chunky" — chú cú của ChunkUp (vẽ bằng SVG, tự thiết kế, không dùng hình của app khác)
type OwlProps = { size?: number; className?: string };

export function Owl({ size = 48, className }: OwlProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" className={className} role="img" aria-label="ChunkUp">
      <defs>
        <linearGradient id="chunkup-owl-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10B981" />
          <stop offset="1" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="118" fill="url(#chunkup-owl-bg)" />
      {/* chỏm tai */}
      <path d="M70 118 L150 150 L96 196 Z" fill="#fff" opacity="0.9" />
      <path d="M442 118 L362 150 L416 196 Z" fill="#fff" opacity="0.9" />
      {/* hai mắt */}
      {[175, 337].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="242" rx="92" ry="92" fill="#fff" />
          <circle cx={cx} cy="245" r="40" fill="#1F2937" />
          <circle cx={cx + 9} cy="228" r="13" fill="#fff" />
        </g>
      ))}
      {/* mỏ */}
      <path d="M226 330 L286 330 L256 392 Z" fill="#F59E0B" />
    </svg>
  );
}
