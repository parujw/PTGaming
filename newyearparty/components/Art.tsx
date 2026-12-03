// Scene props in the same ink-outline style as the goat: envelope, gift box, prizes, racers.
const INK = "#2b1240";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={"logo" + (compact ? " logo--compact" : "")} aria-label="พ.แพะ พาเฮ 2027">
      <span className="logo__p">พ.</span>
      <span className="logo__words">
        <span className="logo__line1">แพะ พาเฮ</span>
        <span className="logo__year">2027</span>
      </span>
    </div>
  );
}

export function Envelope({ open, seal = true, children }: { open: boolean; seal?: boolean; children?: React.ReactNode }) {
  return (
    <div className={"env" + (open ? " env--open" : "")}>
      <div className="env__back" />
      <div className="env__letter">{children}</div>
      <div className="env__front" />
      <div className="env__flap" />
      {seal ? (
        <div className="env__seal" aria-hidden>
          <span>พ.</span>
        </div>
      ) : null}
    </div>
  );
}

export function GiftBox({ size = 120, color = "#ff5fa8", ribbon = "#ffcf3f", question = false }: { size?: number; color?: string; ribbon?: string; question?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden>
      <rect x="18" y="52" width="84" height="60" rx="8" fill={color} stroke={INK} strokeWidth="4" />
      <rect x="12" y="38" width="96" height="20" rx="6" fill={color} stroke={INK} strokeWidth="4" style={{ filter: "brightness(1.12)" }} />
      <path d="M60 38 L60 112" stroke={ribbon} strokeWidth="12" />
      <path d="M60 38 Q38 8 30 26 Q32 40 60 38 Q88 40 90 26 Q82 8 60 38Z" fill={ribbon} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {question ? <text x="60" y="98" textAnchor="middle" fontFamily="Kanit, sans-serif" fontWeight="900" fontSize="34" fill="#fff" stroke={INK} strokeWidth="2">?</text> : null}
    </svg>
  );
}

export function GoldBar({ size = 90 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 60" width={size} height={size * 0.6} aria-hidden>
      <path d="M10 50 L24 14 L76 14 L90 50Z" fill="#ffcf3f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 14 L32 26 L68 26 L76 14" fill="#ffe58a" stroke={INK} strokeWidth="3" />
      <path d="M38 36 L60 36" stroke="#c98f1e" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Cash({ size = 90 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 64" width={size} height={size * 0.64} aria-hidden>
      <rect x="14" y="14" width="76" height="40" rx="5" fill="#9be3a7" stroke={INK} strokeWidth="3.5" transform="rotate(-8 52 34)" />
      <rect x="8" y="16" width="76" height="40" rx="5" fill="#bdf0c5" stroke={INK} strokeWidth="3.5" />
      <circle cx="46" cy="36" r="11" fill="#fff" stroke={INK} strokeWidth="3" />
      <text x="46" y="42" textAnchor="middle" fontFamily="Kanit, sans-serif" fontWeight="800" fontSize="16" fill={INK}>฿</text>
    </svg>
  );
}

export function Horse({ size = 110, color = "#ff5fa8" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 120 100" width={size} height={size * 0.83} aria-hidden>
      <path d="M20 62 Q22 40 50 40 L78 40 Q88 18 104 20 L110 34 L96 40 Q98 62 84 66 L28 70Z" fill={color} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M86 22 Q80 10 92 12" fill="none" stroke={INK} strokeWidth="4" />
      <circle cx="100" cy="28" r="3" fill={INK} />
      <path d="M30 68 L26 92 M44 68 L46 92 M70 66 L68 92 M82 64 L88 90" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M20 54 Q6 52 8 66" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M78 40 Q70 26 82 22" fill="none" stroke="#ffcf3f" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function Kart({ size = 130, color = "#7b3fe4" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 140 80" width={size} height={size * 0.57} aria-hidden>
      <path d="M14 52 L30 30 L96 30 L126 46 L128 58 L12 60Z" fill={color} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M96 30 L110 18 L118 20 L108 36" fill="#ffcf3f" stroke={INK} strokeWidth="3.5" />
      <circle cx="34" cy="62" r="13" fill={INK} /><circle cx="34" cy="62" r="5" fill="#cfd4e6" />
      <circle cx="108" cy="62" r="13" fill={INK} /><circle cx="108" cy="62" r="5" fill="#cfd4e6" />
      <path d="M2 40 L16 40 M0 50 L10 50" stroke="#ffcf3f" strokeWidth="4" strokeLinecap="round" />
      <text x="62" y="50" textAnchor="middle" fontFamily="Kanit, sans-serif" fontWeight="900" fontSize="16" fill="#fff">7</text>
    </svg>
  );
}

export function Sparkle({ size = 28, color = "#ffcf3f" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <path d="M20 0 Q23 17 40 20 Q23 23 20 40 Q17 23 0 20 Q17 17 20 0Z" fill={color} />
    </svg>
  );
}

// Faces of the team. Costume portrait if there is one, else the real photo in a gold costume
// frame, else a goat badge. Never invents a face.
export function Portrait({ art, photo, alt, className = "" }: { art?: string | null; photo?: string | null; alt: string; className?: string }) {
  const src = art || photo;
  if (!src) {
    return (
      <div className={"portrait portrait--empty " + className} role="img" aria-label={alt}>
        <span>พ.</span>
      </div>
    );
  }
  return (
    <div className={"portrait" + (art ? "" : " portrait--photo") + " " + className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} />
    </div>
  );
}
