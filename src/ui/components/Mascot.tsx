// Bộ linh vật của ChunkUp — tự vẽ bằng SVG, cùng một phong cách (khối tròn, mắt to), không dùng hình của app khác.
// Mắt có class "mascot-eye" để CSS cho chớp mắt; cả con có thể nhún nhảy bằng class "mascot-bob".
import type { ReactNode } from 'react';
import { vi } from '../strings.vi';

export const MASCOTS = ['owl', 'fox', 'cat', 'panda', 'penguin', 'bunny'] as const;
export type MascotKind = (typeof MASCOTS)[number];

type Props = { kind?: MascotKind; size?: number; className?: string };

const BG: Record<MascotKind, [string, string]> = {
  owl: ['#10B981', '#38BDF8'],
  fox: ['#FB923C', '#F43F5E'],
  cat: ['#A78BFA', '#6366F1'],
  panda: ['#6EE7B7', '#0EA5E9'],
  penguin: ['#38BDF8', '#2563EB'],
  bunny: ['#F9A8D4', '#C084FC'],
};

/** Mắt tròn: lòng trắng + con ngươi + đốm sáng (đốm sáng làm mắt "sống") */
function Eye({
  cx,
  cy,
  r,
  pupil,
  white = true,
}: {
  cx: number;
  cy: number;
  r: number;
  pupil: number;
  white?: boolean;
}) {
  return (
    <g className="mascot-eye">
      {white && <circle cx={cx} cy={cy} r={r} fill="#fff" />}
      <circle cx={cx} cy={cy + 3} r={pupil} fill="#1F2937" />
      <circle cx={cx + pupil * 0.3} cy={cy - pupil * 0.35} r={pupil * 0.33} fill="#fff" />
    </g>
  );
}

const FACES: Record<MascotKind, ReactNode> = {
  owl: (
    <>
      <path d="M70 118 L150 150 L96 196 Z" fill="#fff" opacity="0.9" />
      <path d="M442 118 L362 150 L416 196 Z" fill="#fff" opacity="0.9" />
      <Eye cx={175} cy={242} r={92} pupil={40} />
      <Eye cx={337} cy={242} r={92} pupil={40} />
      <path d="M226 330 L286 330 L256 392 Z" fill="#F59E0B" />
    </>
  ),
  fox: (
    <>
      <path d="M92 70 L210 170 L110 240 Z" fill="#FFF7ED" />
      <path d="M420 70 L302 170 L402 240 Z" fill="#FFF7ED" />
      <path d="M96 250 Q256 470 416 250 Q350 330 256 330 Q162 330 96 250 Z" fill="#FFF7ED" />
      <Eye cx={186} cy={250} r={0} pupil={30} white={false} />
      <Eye cx={326} cy={250} r={0} pupil={30} white={false} />
      <ellipse cx="256" cy="352" rx="30" ry="22" fill="#1F2937" />
    </>
  ),
  cat: (
    <>
      <path d="M84 84 L200 150 L100 230 Z" fill="#fff" opacity="0.92" />
      <path d="M428 84 L312 150 L412 230 Z" fill="#fff" opacity="0.92" />
      <Eye cx={182} cy={262} r={70} pupil={34} />
      <Eye cx={330} cy={262} r={70} pupil={34} />
      <path d="M236 356 L276 356 L256 380 Z" fill="#F9A8D4" />
      <g stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity="0.85">
        <path d="M90 360 L190 372" />
        <path d="M94 404 L190 390" />
        <path d="M422 360 L322 372" />
        <path d="M418 404 L322 390" />
      </g>
    </>
  ),
  panda: (
    <>
      <circle cx="120" cy="118" r="62" fill="#1F2937" />
      <circle cx="392" cy="118" r="62" fill="#1F2937" />
      <circle cx="256" cy="282" r="196" fill="#fff" />
      <ellipse cx="178" cy="262" rx="62" ry="76" fill="#1F2937" transform="rotate(-20 178 262)" />
      <ellipse cx="334" cy="262" rx="62" ry="76" fill="#1F2937" transform="rotate(20 334 262)" />
      <Eye cx={184} cy={258} r={30} pupil={18} />
      <Eye cx={328} cy={258} r={30} pupil={18} />
      <ellipse cx="256" cy="360" rx="30" ry="20" fill="#1F2937" />
    </>
  ),
  penguin: (
    <>
      <path
        d="M256 110 C120 110 70 230 76 330 C190 300 220 200 256 200 C292 200 322 300 436 330 C442 230 392 110 256 110 Z"
        fill="#1F2937"
      />
      <Eye cx={190} cy={276} r={58} pupil={28} />
      <Eye cx={322} cy={276} r={58} pupil={28} />
      <path d="M220 350 L292 350 L256 400 Z" fill="#F59E0B" />
    </>
  ),
  bunny: (
    <>
      <ellipse cx="180" cy="96" rx="44" ry="110" fill="#fff" transform="rotate(-12 180 96)" />
      <ellipse cx="332" cy="96" rx="44" ry="110" fill="#fff" transform="rotate(12 332 96)" />
      <ellipse cx="180" cy="104" rx="20" ry="76" fill="#FBCFE8" transform="rotate(-12 180 104)" />
      <ellipse cx="332" cy="104" rx="20" ry="76" fill="#FBCFE8" transform="rotate(12 332 104)" />
      <Eye cx={186} cy={290} r={60} pupil={30} />
      <Eye cx={326} cy={290} r={60} pupil={30} />
      <ellipse cx="256" cy="372" rx="22" ry="16" fill="#EC4899" />
      <circle cx="120" cy="368" r="26" fill="#fff" opacity="0.35" />
      <circle cx="392" cy="368" r="26" fill="#fff" opacity="0.35" />
    </>
  ),
};

/** Tên linh vật theo ngôn ngữ giao diện (đọc qua proxy nên đổi ngôn ngữ là đổi theo) */
export const MASCOT_NAMES: Record<MascotKind, string> = vi.mascotNames;

export function Mascot({ kind = 'owl', size = 48, className }: Props) {
  const [a, b] = BG[kind];
  const id = `mascot-bg-${kind}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      className={className}
      role="img"
      aria-label={MASCOT_NAMES[kind]}
    >
      <title>{MASCOT_NAMES[kind]}</title>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="118" fill={`url(#${id})`} />
      {FACES[kind]}
    </svg>
  );
}
