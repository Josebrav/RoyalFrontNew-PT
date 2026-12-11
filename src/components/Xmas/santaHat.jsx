// Gorrito de Santa dibujado en SVG (no necesita imagen) para ponerle encima al logo.
export default function SantaHat({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 64 52" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="xmasHatRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4d5e" />
          <stop offset="0.55" stopColor="#d61f35" />
          <stop offset="1" stopColor="#8f0f22" />
        </linearGradient>
      </defs>
      {/* Cuerpo del gorro, caído hacia la derecha */}
      <path d="M8 40 C 12 22, 24 8, 40 6 C 50 5, 58 12, 60 22 C 56 18, 50 16, 46 18 C 50 24, 52 32, 54 40 Z" fill="url(#xmasHatRed)" />
      <path d="M40 6 C 50 5, 58 12, 60 22 C 57 19, 53 17, 49 17 Z" fill="#000" opacity="0.15" />
      {/* Pompón */}
      <circle cx="58" cy="25" r="5.5" fill="#fff" />
      <circle cx="56.5" cy="23.5" r="2" fill="#e8f1ff" />
      {/* Borde de piel */}
      <rect x="3" y="37" width="56" height="12" rx="6" fill="#fff" />
      <rect x="3" y="43" width="56" height="6" rx="3" fill="#dfe9f5" />
    </svg>
  );
}
