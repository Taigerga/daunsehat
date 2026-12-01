import { cn } from "@workspace/ui/lib/utils"

export function LeafIllustration({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 420"
      className={cn("h-full w-full", className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="leaf-fill" x1="80" y1="360" x2="380" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--primary)" stopOpacity="0.2" />
          <stop offset="0.55" stopColor="var(--primary)" stopOpacity="0.34" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id="leaf-vein" x1="80" y1="360" x2="380" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--primary)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--primary)" stopOpacity="0.62" />
        </linearGradient>
      </defs>

      <path
        d="M84 352c-24-102 20-202 112-264 66-45 144-48 184-28 8 88-34 178-110 238-54 42-124 60-186 54Z"
        fill="url(#leaf-fill)"
        stroke="var(--primary)"
        strokeOpacity="0.38"
        strokeWidth="1.4"
      />
      <path
        d="M84 352C170 280 270 175 380 60"
        stroke="url(#leaf-vein)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g stroke="var(--primary)" strokeOpacity="0.34" strokeWidth="1.1" strokeLinecap="round">
        <path d="M122 314c38-6 72-22 98-48" />
        <path d="M158 274c34-4 64-18 88-40" />
        <path d="M196 232c30-2 56-14 78-34" />
        <path d="M234 190c26-1 48-11 68-28" />
        <path d="M272 148c22 0 40-8 58-22" />
        <path d="M126 310c8 28 8 52-2 74" />
        <path d="M162 270c8 26 8 48 0 68" />
        <path d="M200 228c8 24 8 44 1 62" />
        <path d="M238 186c8 22 8 40 2 56" />
      </g>
      <g fill="var(--accent)" fillOpacity="0.7">
        <circle cx="306" cy="116" r="4.5" />
        <circle cx="286" cy="152" r="3.2" />
        <circle cx="330" cy="92" r="2.4" />
      </g>
    </svg>
  )
}
