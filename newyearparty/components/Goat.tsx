// The พ.แพะ goat: one hand-drawn vector character with outfits and props, so every scene
// shares the same look. Pure SVG, no image files.

export type GoatProps = {
  size?: number;
  outfit?: "none" | "suit" | "tux" | "party" | "chef" | "host";
  glasses?: "none" | "round" | "star";
  prop?: "none" | "gift" | "mic" | "coffee" | "fork" | "laptop" | "cards" | "flag" | "trophy" | "sign" | "envelope";
  hat?: "none" | "party" | "chef" | "crown" | "helmet" | "cap";
  mood?: "happy" | "laugh" | "wow" | "wink";
  flip?: boolean;
  className?: string;
  title?: string;
};

const FUR = "#fdfaf4";
const FUR_SHADE = "#e9dfd0";
const HORN = "#f2c14e";
const HORN_SHADE = "#c98f1e";
const INK = "#2b1240";

export function Goat({ size = 160, outfit = "none", glasses = "none", prop = "none", hat = "none", mood = "happy", flip, className, title }: GoatProps) {
  return (
    <svg
      viewBox="0 0 200 220"
      width={size}
      height={(size * 220) / 200}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      {title ? <title>{title}</title> : null}
      {/* body */}
      <ellipse cx="100" cy="182" rx="52" ry="34" fill={FUR} stroke={INK} strokeWidth="4" />
      {outfit === "suit" || outfit === "tux" || outfit === "host" ? (
        <g>
          <path d="M52 178 Q60 150 100 148 Q140 150 148 178 Q140 214 100 216 Q60 214 52 178Z"
            fill={outfit === "host" ? "#f5c542" : outfit === "tux" ? "#24123d" : "#5b2a9c"} stroke={INK} strokeWidth="4" />
          <path d="M86 150 L100 186 L114 150" fill="#fff" stroke={INK} strokeWidth="3" />
          {outfit === "host" ? <path d="M60 170 L70 175 M140 170 L130 175 M70 200 L80 196 M130 200 L120 196" stroke="#fff6cf" strokeWidth="3" strokeLinecap="round" /> : null}
          <path d="M90 156 L100 162 L110 156 L110 168 L100 162 L90 168Z" fill={outfit === "tux" ? "#ff5fa8" : "#ffcf3f"} stroke={INK} strokeWidth="2.5" />
        </g>
      ) : null}
      {outfit === "chef" ? (
        <g>
          <path d="M54 176 Q62 150 100 148 Q138 150 146 176 Q140 214 100 216 Q60 214 54 176Z" fill="#fff" stroke={INK} strokeWidth="4" />
          <circle cx="92" cy="172" r="3.5" fill={INK} /><circle cx="108" cy="172" r="3.5" fill={INK} />
          <circle cx="92" cy="190" r="3.5" fill={INK} /><circle cx="108" cy="190" r="3.5" fill={INK} />
        </g>
      ) : null}
      {outfit === "party" ? (
        <path d="M56 170 Q100 150 144 170" fill="none" stroke="#ff5fa8" strokeWidth="9" strokeLinecap="round" strokeDasharray="2 14" />
      ) : null}

      {/* horns */}
      <path d="M72 50 Q52 14 30 26 Q46 30 52 58Z" fill={HORN} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M128 50 Q148 14 170 26 Q154 30 148 58Z" fill={HORN} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M46 30 Q52 36 54 44 M154 30 Q148 36 146 44" stroke={HORN_SHADE} strokeWidth="3" fill="none" />
      {/* ears */}
      <path d="M56 70 Q22 70 14 88 Q36 96 62 86Z" fill={FUR} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M144 70 Q178 70 186 88 Q164 96 138 86Z" fill={FUR} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 86 Q38 90 54 84 M176 86 Q162 90 146 84" stroke="#f7a8c9" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* head */}
      <path d="M58 64 Q60 38 100 38 Q140 38 142 64 L138 118 Q132 150 100 152 Q68 150 62 118Z" fill={FUR} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M86 40 Q92 28 100 34 Q108 26 114 40" fill={FUR} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {/* muzzle */}
      <ellipse cx="100" cy="124" rx="28" ry="22" fill={FUR_SHADE} stroke={INK} strokeWidth="3.5" />
      <ellipse cx="91" cy="118" rx="4" ry="3" fill={INK} />
      <ellipse cx="109" cy="118" rx="4" ry="3" fill={INK} />
      {mood === "laugh" ? (
        <path d="M86 130 Q100 150 114 130Z" fill="#c2185b" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      ) : mood === "wow" ? (
        <ellipse cx="100" cy="136" rx="6" ry="8" fill="#c2185b" stroke={INK} strokeWidth="3" />
      ) : (
        <path d="M88 132 Q100 142 112 132" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      )}
      {/* beard */}
      <path d="M92 146 Q100 172 108 146" fill={FUR} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      {/* cheeks */}
      <circle cx="70" cy="104" r="7" fill="#ff8fc2" opacity=".55" />
      <circle cx="130" cy="104" r="7" fill="#ff8fc2" opacity=".55" />
      {/* eyes */}
      {mood === "wink" ? (
        <>
          <path d="M72 84 Q80 78 88 84" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="120" cy="84" rx="7" ry="9" fill={INK} /><circle cx="122" cy="81" r="2.5" fill="#fff" />
        </>
      ) : mood === "laugh" ? (
        <>
          <path d="M72 86 Q80 76 88 86" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M112 86 Q120 76 128 86" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="80" cy="84" rx="7" ry="9" fill={INK} /><circle cx="82" cy="81" r="2.5" fill="#fff" />
          <ellipse cx="120" cy="84" rx="7" ry="9" fill={INK} /><circle cx="122" cy="81" r="2.5" fill="#fff" />
        </>
      )}
      {glasses === "round" ? (
        <g fill="rgba(255,255,255,.18)" stroke="#ffcf3f" strokeWidth="4">
          <circle cx="80" cy="84" r="14" /><circle cx="120" cy="84" r="14" />
          <path d="M94 84 L106 84 M66 82 L58 78 M134 82 L142 78" fill="none" />
        </g>
      ) : null}
      {glasses === "star" ? (
        <g stroke={INK} strokeWidth="3" fill="#ff5fa8">
          <path d="M80 68 L84 78 L95 78 L86 85 L90 96 L80 89 L70 96 L74 85 L65 78 L76 78Z" />
          <path d="M120 68 L124 78 L135 78 L126 85 L130 96 L120 89 L110 96 L114 85 L105 78 L116 78Z" />
          <path d="M94 82 L106 82" fill="none" />
        </g>
      ) : null}

      {/* hats */}
      {hat === "party" ? (
        <g>
          <path d="M84 44 L100 2 L116 44Z" fill="#b86cff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M90 30 L110 30 M94 18 L106 18" stroke="#ffcf3f" strokeWidth="4" />
          <circle cx="100" cy="4" r="7" fill="#ffcf3f" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
      {hat === "chef" ? (
        <g>
          <path d="M74 46 Q60 20 82 18 Q88 0 104 8 Q120 0 124 18 Q144 20 126 46Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <rect x="76" y="40" width="48" height="12" rx="4" fill="#fff" stroke={INK} strokeWidth="4" />
        </g>
      ) : null}
      {hat === "crown" ? (
        <path d="M74 44 L78 16 L90 32 L100 10 L110 32 L122 16 L126 44Z" fill="#ffcf3f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      ) : null}
      {hat === "helmet" ? (
        <g>
          <path d="M60 58 Q62 20 100 20 Q138 20 140 58Z" fill="#ff5fa8" stroke={INK} strokeWidth="4" />
          <path d="M100 20 L100 58" stroke="#fff" strokeWidth="6" />
          <rect x="58" y="54" width="84" height="10" rx="5" fill="#2b1240" />
        </g>
      ) : null}
      {hat === "cap" ? (
        <g>
          <path d="M64 52 Q66 24 100 24 Q134 24 136 52Z" fill="#7b3fe4" stroke={INK} strokeWidth="4" />
          <path d="M126 50 Q160 48 168 58 Q140 62 124 56Z" fill="#7b3fe4" stroke={INK} strokeWidth="4" />
          <circle cx="100" cy="24" r="5" fill="#ffcf3f" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}

      {/* props held in front */}
      {prop === "gift" ? (
        <g>
          <rect x="70" y="170" width="60" height="46" rx="6" fill="#ff5fa8" stroke={INK} strokeWidth="4" />
          <rect x="66" y="160" width="68" height="16" rx="5" fill="#ff86bd" stroke={INK} strokeWidth="4" />
          <path d="M100 160 L100 216" stroke="#ffcf3f" strokeWidth="9" />
          <path d="M100 160 Q84 140 78 152 Q80 162 100 160 Q120 162 122 152 Q116 140 100 160Z" fill="#ffcf3f" stroke={INK} strokeWidth="3.5" />
        </g>
      ) : null}
      {prop === "mic" ? (
        <g>
          <path d="M138 196 L156 150" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <circle cx="158" cy="144" r="13" fill="#ffcf3f" stroke={INK} strokeWidth="4" />
          <path d="M150 140 L166 148" stroke={INK} strokeWidth="2" />
        </g>
      ) : null}
      {prop === "coffee" ? (
        <g>
          <path d="M80 172 L120 172 L116 210 L84 210Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M120 180 Q134 182 132 194 Q130 202 118 200" fill="none" stroke={INK} strokeWidth="4" />
          <rect x="80" y="166" width="40" height="8" rx="3" fill="#8d5a3b" stroke={INK} strokeWidth="3" />
          <path d="M92 158 Q88 150 94 144 M106 158 Q102 150 108 144" stroke="#fff" strokeWidth="3" fill="none" opacity=".8" />
        </g>
      ) : null}
      {prop === "fork" ? (
        <g>
          <ellipse cx="100" cy="196" rx="40" ry="14" fill="#fff" stroke={INK} strokeWidth="4" />
          <path d="M80 192 Q92 176 108 182 Q122 176 124 192Z" fill="#f59e0b" stroke={INK} strokeWidth="3" />
          <circle cx="92" cy="184" r="5" fill="#ef4444" /><circle cx="110" cy="182" r="4" fill="#22c55e" />
          <path d="M148 206 L150 160 M144 160 L144 172 M150 160 L150 172 M156 160 L156 172" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ) : null}
      {prop === "laptop" ? (
        <g>
          <path d="M66 166 L134 166 L128 200 L72 200Z" fill="#cfd4e6" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <rect x="56" y="198" width="88" height="10" rx="4" fill="#9aa3bf" stroke={INK} strokeWidth="4" />
          <path d="M84 178 L96 178 L100 186 L106 172 L116 186" stroke="#7b3fe4" strokeWidth="3.5" fill="none" />
        </g>
      ) : null}
      {prop === "cards" ? (
        <g>
          <rect x="70" y="164" width="34" height="48" rx="5" fill="#fff" stroke={INK} strokeWidth="3.5" transform="rotate(-16 87 188)" />
          <rect x="84" y="160" width="34" height="48" rx="5" fill="#4fa7ff" stroke={INK} strokeWidth="3.5" />
          <circle cx="101" cy="184" r="9" fill="#fff" stroke={INK} strokeWidth="3" />
          <rect x="98" y="164" width="34" height="48" rx="5" fill="#fff" stroke={INK} strokeWidth="3.5" transform="rotate(16 115 188)" />
        </g>
      ) : null}
      {prop === "flag" ? (
        <g>
          <path d="M150 210 L150 120" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M150 122 L188 132 L150 144Z" fill="#ff5fa8" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        </g>
      ) : null}
      {prop === "trophy" ? (
        <g>
          <path d="M80 158 L120 158 Q120 192 100 196 Q80 192 80 158Z" fill="#ffcf3f" stroke={INK} strokeWidth="4" />
          <path d="M80 164 Q64 166 70 180 Q76 186 84 182 M120 164 Q136 166 130 180 Q124 186 116 182" fill="none" stroke={INK} strokeWidth="4" />
          <rect x="88" y="196" width="24" height="8" fill="#c98f1e" stroke={INK} strokeWidth="3" />
          <rect x="80" y="204" width="40" height="10" rx="3" fill="#7b3fe4" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
      {prop === "sign" ? (
        <g>
          <path d="M100 212 L100 182" stroke={INK} strokeWidth="5" />
          <rect x="62" y="152" width="76" height="34" rx="8" fill="#ffcf3f" stroke={INK} strokeWidth="4" />
          <path d="M76 162 Q86 178 98 162 M104 170 L124 170" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      ) : null}
      {prop === "envelope" ? (
        <g>
          <rect x="64" y="164" width="72" height="48" rx="5" fill="#fff4d6" stroke={INK} strokeWidth="4" />
          <path d="M64 168 L100 192 L136 168" fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <circle cx="100" cy="192" r="8" fill="#e11d74" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
    </svg>
  );
}
