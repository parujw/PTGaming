"use client";
import { motion, useReducedMotion } from "framer-motion";
import { Goat, type GoatProps } from "./Goat";
import { sfx } from "./sound";

export function BigButton({ children, onClick, disabled, variant = "gold", type = "button", busy }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: "gold" | "pink" | "ghost"; type?: "button" | "submit"; busy?: boolean;
}) {
  return (
    <motion.button
      type={type}
      className={"bigbtn bigbtn--" + variant}
      disabled={disabled || busy}
      whileTap={{ scale: 0.95 }}
      onClick={() => { sfx.tap(); onClick?.(); }}
    >
      {busy ? <span className="spinner" aria-hidden /> : null}
      <span>{children}</span>
    </motion.button>
  );
}

export function Marquee({ className = "" }: { className?: string }) {
  return <div className={"bulbs " + className} aria-hidden />;
}

// A goat that hops, sways or dances in place.
export function LiveGoat({ moveKind = "hop", delay = 0, ...g }: GoatProps & { moveKind?: "hop" | "sway" | "dance" | "none"; delay?: number }) {
  const reduce = useReducedMotion();
  const anim = reduce || moveKind === "none" ? {} :
    moveKind === "hop" ? { y: [0, -14, 0] } :
    moveKind === "sway" ? { rotate: [-5, 5, -5] } :
    { rotate: [-10, 10, -10], y: [0, -8, 0] };
  return (
    <motion.div className="livegoat" animate={anim} transition={{ duration: moveKind === "dance" ? 0.7 : 1.3, repeat: Infinity, ease: "easeInOut", delay }}>
      <Goat {...g} />
    </motion.div>
  );
}

// Goats trot across the bottom of the screen.
export function GoatParade({ count = 5, speed = 14 }: { count?: number; speed?: number }) {
  const reduce = useReducedMotion();
  const kinds: GoatProps[] = [
    { outfit: "tux", glasses: "round", prop: "gift" },
    { hat: "party", prop: "flag", mood: "laugh" },
    { outfit: "suit", glasses: "star", prop: "mic" },
    { hat: "crown", prop: "gift", mood: "wink" },
    { outfit: "chef", hat: "chef", prop: "fork" },
    { outfit: "party", hat: "cap", prop: "envelope" },
  ];
  return (
    <div className="parade" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          className="parade__goat"
          initial={{ x: "-30vw" }}
          animate={reduce ? { x: `${10 + i * 18}vw` } : { x: ["-30vw", "120vw"] }}
          transition={reduce ? { duration: 0 } : { duration: speed, repeat: Infinity, ease: "linear", delay: (i * speed) / count }}
        >
          <motion.div animate={reduce ? {} : { y: [0, -10, 0] }} transition={{ duration: 0.45, repeat: Infinity }}>
            <Goat size={86} {...kinds[i % kinds.length]} />
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
}

export function StepHeader({ n, title, kicker }: { n: number; title: string; kicker?: string }) {
  return (
    <header className="stephead">
      <span className="stephead__n">STEP {String(n).padStart(2, "0")}</span>
      {kicker ? <span className="stephead__kicker">{kicker}</span> : null}
      <h2 className="stephead__title">{title}</h2>
    </header>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <div className="toast" role="status">{msg}</div>;
}
