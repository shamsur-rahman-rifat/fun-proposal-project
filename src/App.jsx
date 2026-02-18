import { useState, useEffect, useRef, useCallback } from "react";

const rnd = (min, max) => Math.random() * (max - min) + min;

const NO_PHRASES = [
  "No 😢",
  "Are you sure? 🤔",
  "Really?? 😅",
  "Think again 😏",
  "Nope 😜",
  "Don't do this 🥺",
  "Wrong button! 😂",
  "Not that one! 💀",
  "Nice try! 😈",
  "Run away! 🏃",
  "Never! 😤",
  "Not happening 🙈",
  "Catch me! 😂",
  "Too slow! ⚡",
];

// ── Sub-components ──────────────────────────────────────────
function FloatingHeart({ style }) {
  return <div className="lp-bg-heart" style={style} aria-hidden>♥</div>;
}

function Confetti({ pieces }) {
  return (
    <div className="lp-confetti-wrap" aria-hidden>
      {pieces.map((p) => (
        <div
          key={p.id}
          className="lp-confetti-piece"
          style={{
            left: p.x + "%",
            background: p.color,
            animationDuration: p.dur + "s",
            animationDelay: p.delay + "s",
            width: p.size + "px",
            height: p.size + "px",
            borderRadius: p.round ? "50%" : "3px",
          }}
        />
      ))}
    </div>
  );
}

function HeartBurst({ bursts }) {
  return (
    <>
      {bursts.map((b) => (
        <div
          key={b.id}
          className="lp-burst-heart"
          style={{ left: b.x, top: b.y, fontSize: b.size + "px" }}
          aria-hidden
        >
          ❤️
        </div>
      ))}
    </>
  );
}

// ── Main Component ──────────────────────────────────────────
export default function LoveProposal() {
  const [answered, setAnswered] = useState(false);
  const [noPhrase, setNoPhrase] = useState("No 😢");

  // noPos: null means "not pinned yet — render invisible to measure"
  // Once measured on mount, it becomes {x, y} and stays fixed forever
  const [noPos, setNoPos]       = useState(null);
  const [noScale, setNoScale]   = useState(1);
  const [noRotate, setNoRotate] = useState(0);
  const [bursts, setBursts]     = useState([]);
  const [confetti, setConfetti] = useState([]);
  const [theme, setTheme]       = useState("light");
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [loaded, setLoaded]     = useState(false);

  const noRef      = useRef(null);
  const anchorRef  = useRef(null); // invisible anchor beside Yes button
  const burstId    = useRef(0);
  const confId     = useRef(0);
  const attempts   = useRef(0);

  // ── Fade in ─────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 80);
    return () => clearTimeout(t);
  }, []);

  // ── Pin No button exactly where anchor div is ────────────
  // The anchor is a real in-flow div rendered beside Yes button.
  // We read its position and snap the fixed No button there.
  // requestAnimationFrame ensures layout is fully painted first.
  useEffect(() => {
    if (answered) return;
    const pin = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      setNoPos({ x: rect.left, y: rect.top });
    };
    // Double rAF: first frame commits layout, second frame reads it correctly
    const raf = requestAnimationFrame(() => requestAnimationFrame(pin));
    return () => cancelAnimationFrame(raf);
  }, [answered]);

  // ── Parallax ────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      setParallax({
        x: ((e.clientX - cx) / cx) * 14,
        y: ((e.clientY - cy) / cy) * 14,
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // ── Background hearts ────────────────────────────────────
  const bgHearts = useRef(
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      style: {
        left:              rnd(0, 100) + "%",
        top:               rnd(0, 100) + "%",
        fontSize:          rnd(16, 52) + "px",
        opacity:           rnd(0.04, 0.16),
        animationDuration: rnd(8, 22) + "s",
        animationDelay:    rnd(0, 12) + "s",
        color: i % 2 === 0 ? "#ff6b9d" : "#c44dff",
      },
    }))
  ).current;

  // ── Move No — guaranteed fully on-screen every time ─────
  const moveNo = useCallback(() => {
    if (answered) return;
    const btn = noRef.current;
    if (!btn) return;

    attempts.current += 1;

    // getBoundingClientRect gives VISUAL size (accounts for current scale)
    const rect = btn.getBoundingClientRect();
    const bw = rect.width;
    const bh = rect.height;
    const pad = 24;

    const maxX = window.innerWidth  - bw - pad;
    const maxY = window.innerHeight - bh - pad;

    // Keep trying until we get a position far enough from the current one
    let newX, newY, tries = 0;
    const curX = noPos?.x ?? 0;
    const curY = noPos?.y ?? 0;
    do {
      newX = rnd(pad, Math.max(pad + 2, maxX));
      newY = rnd(pad, Math.max(pad + 2, maxY));
      tries++;
    } while (tries < 15 && Math.abs(newX - curX) < 100 && Math.abs(newY - curY) < 100);

    const newScale = Math.max(0.65, 1 - attempts.current * 0.04);

    setNoPos({ x: newX, y: newY });
    setNoScale(newScale);
    setNoRotate(rnd(-20, 20));
    setNoPhrase(NO_PHRASES[Math.floor(rnd(0, NO_PHRASES.length))]);
  }, [answered, noPos]);

  // ── Confetti ─────────────────────────────────────────────
  const spawnConfetti = useCallback(() => {
    const colors = ["#ff6b9d","#ffb3d1","#c44dff","#ff4757","#ffd700","#00d2ff","#ff9a3c"];
    setConfetti(
      Array.from({ length: 110 }, () => ({
        id:    confId.current++,
        x:     rnd(0, 100),
        color: colors[Math.floor(rnd(0, colors.length))],
        dur:   rnd(2.2, 4.5),
        delay: rnd(0, 1.8),
        size:  rnd(6, 15),
        round: Math.random() > 0.5,
      }))
    );
  }, []);

  // ── Burst hearts ─────────────────────────────────────────
  const spawnBurst = useCallback(() => {
    const cx = window.innerWidth  / 2;
    const cy = window.innerHeight / 2;
    setBursts(
      Array.from({ length: 28 }, () => ({
        id:   burstId.current++,
        x:    cx + rnd(-170, 170) + "px",
        y:    cy + rnd(-140, 140) + "px",
        size: rnd(24, 56),
      }))
    );
    setTimeout(() => setBursts([]), 2600);
  }, []);

  // ── Sound ────────────────────────────────────────────────
  const playSound = useCallback(() => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const note = (freq, start, dur) => {
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.28, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur + 0.05);
      };
      [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.13, 0.45));
    } catch (_) {}
  }, []);

  const handleYes = () => {
    playSound();
    spawnBurst();
    spawnConfetti();
    setTimeout(() => setAnswered(true), 420);
  };

  const isDark = theme === "dark";

  return (
    <div className={`lp-root${loaded ? " lp-loaded" : ""}${isDark ? " lp-dark" : ""}`}>

      <div className="lp-bg-gradient" />

      {bgHearts.map((h) => <FloatingHeart key={h.id} style={h.style} />)}

      {confetti.length > 0 && <Confetti pieces={confetti} />}
      <HeartBurst bursts={bursts} />

      <button
        className="lp-theme-btn"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        aria-label="Toggle theme"
      >
        {isDark ? "☀️" : "🌙"}
      </button>

      {/* Card */}
      <div
        className="lp-card"
        style={{ transform: `translate(${parallax.x * 0.45}px, ${parallax.y * 0.45}px)` }}
      >
        {!answered ? (
          <>
            <span className="lp-emoji-top" aria-hidden>💌</span>
            <h1 className="lp-heading">Do you love me? ❤️</h1>
            <p className="lp-subtitle">Your answer could change everything… choose wisely 😊</p>

            <div className="lp-buttons">
              {/* YES button */}
              <button className="lp-btn lp-btn-yes" onClick={handleYes}>
                Yes 💖
              </button>

              {/*
                Anchor div — same size as the No button.
                Sits beside Yes in normal flow so the card layout looks correct.
                The real No button (fixed overlay) snaps to this exact position on mount.
                After first escape, this anchor stays as a ghost placeholder.
              */}
              <div
                ref={anchorRef}
                className="lp-no-anchor"
                aria-hidden
              />
            </div>
          </>
        ) : (
          <div className="lp-success">
            <span className="lp-success-emoji" aria-label="Love">🥰</span>
            <h2 className="lp-success-heading">Yayyy!! I knew it!! 🥰💍</h2>
            <p className="lp-success-sub">You just made me the happiest person alive! 💕✨</p>
            <div className="lp-hearts-row" aria-hidden>
              {["❤️","💖","💗","💓","💞"].map((h, i) => (
                <span key={i} className="lp-dance-heart" style={{ animationDelay: i * 0.14 + "s" }}>
                  {h}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* NO button — always position:fixed, rendered OUTSIDE the card */}
      {!answered && (
        <button
          ref={noRef}
          className="lp-btn lp-btn-no"
          onMouseEnter={moveNo}
          onTouchStart={(e) => { e.preventDefault(); moveNo(); }}
          style={
            noPos
              ? {
                  position:  "fixed",
                  left:      noPos.x + "px",
                  top:       noPos.y + "px",
                  transform: `scale(${noScale}) rotate(${noRotate}deg)`,
                  zIndex:    9999,
                  // No transition on initial placement so it snaps exactly to anchor
                  // Transition is added via CSS class after first move (see below)
                  transition: attempts.current > 0
                    ? "left 0.45s cubic-bezier(.22,.61,.36,1), top 0.45s cubic-bezier(.22,.61,.36,1), transform 0.45s cubic-bezier(.34,1.56,.64,1)"
                    : "none",
                }
              : {
                  // Not measured yet — hide it for one frame
                  position: "fixed",
                  opacity: 0,
                  pointerEvents: "none",
                  left: "-9999px",
                  top: "-9999px",
                }
          }
        >
          {noPhrase}
        </button>
      )}

      <style>{STYLES}</style>
    </div>
  );
}

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,400&family=DM+Sans:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .lp-root {
    min-height: 100vh; min-height: 100dvh;
    display: flex; align-items: center; justify-content: center;
    font-family: 'DM Sans', sans-serif;
    overflow: hidden; position: relative;
    opacity: 0; transition: opacity 0.75s ease;
  }
  .lp-root.lp-loaded { opacity: 1; }

  .lp-bg-gradient {
    position: fixed; inset: 0; z-index: 0;
    background: linear-gradient(135deg,
      #ffe0ec 0%, #ffd0f0 25%, #e8c8ff 55%, #ffc8e8 80%, #ffe0d0 100%);
    background-size: 400% 400%;
    animation: gradShift 16s ease infinite;
  }
  .lp-dark .lp-bg-gradient {
    background: linear-gradient(135deg,
      #1a0a14 0%, #2d1040 30%, #1a0a28 60%, #2d1020 100%);
    background-size: 400% 400%;
  }
  @keyframes gradShift {
    0%   { background-position: 0%   50%; }
    50%  { background-position: 100% 50%; }
    100% { background-position: 0%   50%; }
  }

  .lp-bg-heart {
    position: fixed; pointer-events: none; user-select: none; z-index: 1;
    animation: floatHeart ease-in-out infinite;
  }
  @keyframes floatHeart {
    0%,100% { transform: translateY(0px)   scale(1)   rotate(0deg);  }
    50%     { transform: translateY(-38px) scale(1.1) rotate(12deg); }
  }

  .lp-card {
    position: relative; z-index: 10;
    background: rgba(255,255,255,0.42);
    backdrop-filter: blur(30px) saturate(180%);
    -webkit-backdrop-filter: blur(30px) saturate(180%);
    border: 1.5px solid rgba(255,255,255,0.65);
    border-radius: 32px;
    padding: clamp(2rem,6vw,4.5rem) clamp(1.5rem,7vw,5rem);
    max-width: min(580px, 92vw); width: 100%;
    box-shadow: 0 8px 48px rgba(196,77,255,0.18), 0 2px 0 rgba(255,255,255,0.9) inset;
    text-align: center;
    transition: transform 0.12s ease;
  }
  .lp-dark .lp-card {
    background: rgba(28,8,40,0.58);
    border-color: rgba(255,255,255,0.1);
    box-shadow: 0 8px 48px rgba(196,77,255,0.38);
  }

  /* Anchor — same visual size as the No button, keeps card layout stable */
  .lp-no-anchor {
    display: inline-flex;
    align-items: center; justify-content: center;
    min-width: 115px;
    padding: 0.75em 2.1em;
    border-radius: 999px;
    border: 1.5px dashed rgba(200,100,160,0.3);
    background: rgba(255,255,255,0.15);
    font-size: clamp(0.95rem,3vw,1.15rem);
    /* invisible text to match height */
    color: transparent;
    user-select: none; pointer-events: none;
  }
  .lp-no-anchor::after { content: 'No 😢'; }
  .lp-dark .lp-no-anchor {
    background: rgba(80,20,60,0.18);
    border-color: rgba(200,100,255,0.2);
  }

  .lp-emoji-top {
    font-size: clamp(2.5rem,8vw,4rem);
    display: block; margin-bottom: 0.4rem;
    animation: emojiFloat 3.2s ease-in-out infinite;
  }
  @keyframes emojiFloat {
    0%,100% { transform: translateY(0);     }
    50%     { transform: translateY(-14px); }
  }

  .lp-heading {
    font-family: 'Playfair Display', serif;
    font-size: clamp(1.75rem,5.5vw,3rem);
    font-weight: 700; color: #c44dff;
    line-height: 1.2; margin-bottom: 0.7rem;
    cursor: default;
    animation: headFloat 4s ease-in-out infinite;
    transition: text-shadow 0.3s ease;
  }
  .lp-dark .lp-heading { color: #e89aff; }
  .lp-heading:hover { text-shadow: 0 0 28px #c44dff99, 0 0 56px #ff6b9d55; }
  @keyframes headFloat {
    0%,100% { transform: translateY(0);    }
    50%     { transform: translateY(-8px); }
  }

  .lp-subtitle {
    font-size: clamp(0.88rem,2.5vw,1.1rem);
    color: #7a4f7a; font-weight: 300;
    font-style: italic; line-height: 1.55;
    margin-bottom: 2.2rem;
  }
  .lp-dark .lp-subtitle { color: #c49ac4; }

  .lp-buttons {
    display: flex; gap: 1rem;
    justify-content: center; flex-wrap: wrap; align-items: center;
  }

  .lp-btn {
    font-family: 'DM Sans', sans-serif;
    font-size: clamp(0.95rem,3vw,1.15rem);
    font-weight: 500; padding: 0.75em 2.1em;
    border: none; border-radius: 999px;
    cursor: pointer; letter-spacing: 0.02em;
    white-space: nowrap; min-width: 115px;
  }

  .lp-btn-yes {
    background: linear-gradient(135deg, #ff6b9d 0%, #c44dff 100%);
    color: #fff;
    box-shadow: 0 4px 22px rgba(196,77,255,0.38);
    transition: transform 0.28s cubic-bezier(.34,1.56,.64,1), box-shadow 0.28s ease;
  }
  .lp-btn-yes:hover {
    transform: scale(1.11) translateY(-3px);
    box-shadow: 0 10px 36px rgba(196,77,255,0.65), 0 0 28px rgba(255,107,157,0.45);
  }
  .lp-btn-yes:active { transform: scale(0.96); }

  /* No button base styles — transition handled inline (none on first snap, smooth after) */
  .lp-btn-no {
    background: rgba(255,255,255,0.52);
    color: #a06080;
    border: 1.5px solid rgba(200,100,160,0.3);
    box-shadow: 0 2px 12px rgba(160,96,128,0.15);
    transform-origin: center center;
  }
  .lp-dark .lp-btn-no {
    background: rgba(80,20,60,0.45);
    color: #e89aff;
    border-color: rgba(200,100,255,0.28);
  }

  .lp-confetti-wrap {
    position: fixed; inset: 0; pointer-events: none; z-index: 50; overflow: hidden;
  }
  .lp-confetti-piece {
    position: absolute; top: -18px;
    animation: confettiFall linear forwards;
  }
  @keyframes confettiFall {
    0%   { transform: translateY(-20px) rotate(0deg)   scale(1);   opacity: 1; }
    80%  {                                                          opacity: 1; }
    100% { transform: translateY(110vh) rotate(780deg) scale(0.4); opacity: 0; }
  }

  .lp-burst-heart {
    position: fixed; pointer-events: none; z-index: 60;
    animation: burstUp 2.2s ease-out forwards;
  }
  @keyframes burstUp {
    0%   { transform: translate(-50%,-50%) scale(0);                   opacity: 1; }
    40%  {                                                              opacity: 1; }
    100% { transform: translate(-50%, calc(-50% - 180px)) scale(1.3); opacity: 0; }
  }

  .lp-success { animation: successPop 0.65s cubic-bezier(.34,1.56,.64,1) both; }
  @keyframes successPop {
    from { transform: scale(0.65); opacity: 0; }
    to   { transform: scale(1);    opacity: 1; }
  }
  .lp-success-emoji {
    font-size: clamp(3rem,12vw,5.5rem);
    display: block; margin-bottom: 0.5rem;
    animation: heartbeat 0.75s ease-in-out infinite alternate;
  }
  @keyframes heartbeat {
    from { transform: scale(1);    }
    to   { transform: scale(1.18); }
  }
  .lp-success-heading {
    font-family: 'Playfair Display', serif;
    font-size: clamp(1.55rem,5vw,2.6rem);
    color: #c44dff; line-height: 1.3; margin-bottom: 0.6rem;
  }
  .lp-dark .lp-success-heading { color: #e89aff; }
  .lp-success-sub {
    font-size: clamp(0.88rem,2.5vw,1.1rem);
    color: #7a4f7a; font-style: italic; margin-bottom: 1.6rem;
  }
  .lp-dark .lp-success-sub { color: #c49ac4; }
  .lp-hearts-row {
    display: flex; justify-content: center; gap: 0.5rem; font-size: 1.9rem;
  }
  .lp-dance-heart {
    display: inline-block;
    animation: danceHeart 0.85s ease-in-out infinite alternate;
  }
  @keyframes danceHeart {
    from { transform: translateY(0)     rotate(-12deg) scale(1);    }
    to   { transform: translateY(-15px) rotate( 12deg) scale(1.22); }
  }

  .lp-theme-btn {
    position: fixed; top: 1rem; right: 1rem; z-index: 300;
    width: 46px; height: 46px; font-size: 1.25rem;
    border: 1px solid rgba(255,255,255,0.5); border-radius: 50%;
    background: rgba(255,255,255,0.62);
    backdrop-filter: blur(14px); cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 14px rgba(0,0,0,0.1);
    transition: transform 0.22s ease;
  }
  .lp-dark .lp-theme-btn {
    background: rgba(28,8,40,0.65);
    border-color: rgba(255,255,255,0.15);
  }
  .lp-theme-btn:hover { transform: scale(1.13); }

  @media (max-width: 420px) {
    .lp-card { padding: 1.75rem 1.25rem; border-radius: 24px; }
    .lp-btn  { font-size: 0.9rem; padding: 0.65em 1.5em; min-width: 100px; }
    .lp-no-anchor { min-width: 100px; padding: 0.65em 1.5em; }
  }
`;