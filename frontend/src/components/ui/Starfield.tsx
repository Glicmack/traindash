"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  hue: number;
  brightnessMin: number;
  brightnessMax: number;
  twinkleDuration: number;
  twinkleDelay: number;
  layer: 0 | 1 | 2;
}

interface ShooterParams {
  id: number;
  startX: number;        // viewport %
  startY: number;
  endX: number;          // viewport %
  endY: number;
  angleDeg: number;
  duration: number;      // s
  trailLen: number;      // px
  hue: number;
}

interface StarfieldProps {
  count?: number;
  shooterSlots?: number;
  cursorAura?: boolean;
}

/**
 * Rolls-Royce starlight ceiling.
 * - Static parallax stars (3 layers) with CSS twinkle (zero JS per frame).
 * - Truly random shooting stars (per-instance random angle/origin/destination/duration/trail).
 * - Mouse parallax via single rAF loop.
 * - Cursor aura as a CSS-animated div (zero JS per frame).
 */
export function Starfield({ count = 140, shooterSlots = 3, cursorAura = true }: StarfieldProps) {
  const layerRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const auraRef = useRef<HTMLDivElement>(null);

  const stars = useMemo<Star[]>(() => {
    return Array.from({ length: count }).map((_, i) => {
      const layer = (i % 3) as 0 | 1 | 2;
      const sizeBase = layer === 0 ? 0.6 : layer === 1 ? 1.0 : 1.4;
      const size = sizeBase + Math.random() * sizeBase * 1.6;
      const hueRoll = Math.random();
      const hue = hueRoll < 0.7 ? 200 : hueRoll < 0.85 ? 185 : 270;
      const brightnessMin = layer === 0 ? 0.05 : layer === 1 ? 0.12 : 0.25;
      const brightnessMax = layer === 0 ? 0.35 : layer === 1 ? 0.7 : 0.95;
      return {
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size,
        hue,
        brightnessMin,
        brightnessMax,
        twinkleDuration: 2.5 + Math.random() * 5,
        twinkleDelay: -Math.random() * 8,
        layer,
      };
    });
  }, [count]);

  useEffect(() => {
    let raf = 0;
    let targetX = 0, targetY = 0;
    let currentX = 0, currentY = 0;

    const onMove = (e: MouseEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const layerIntensities = [3, 8, 18];
    const tick = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      layerRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `translate3d(${(-currentX * layerIntensities[i]).toFixed(2)}px, ${(-currentY * layerIntensities[i]).toFixed(2)}px, 0)`;
      });
      if (auraRef.current) {
        const x = (currentX + 1) * 50;
        const y = (currentY + 1) * 50;
        auraRef.current.style.transform = `translate3d(${x}vw, ${y}vh, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const layers: Star[][] = [[], [], []];
  stars.forEach((s) => layers[s.layer].push(s));

  return (
    <div className="starfield-container pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {layers.map((layerStars, layerIdx) => (
        <div
          key={layerIdx}
          ref={(el) => { layerRefs.current[layerIdx] = el; }}
          className="absolute inset-[-2%]"
          style={{ willChange: "transform", contain: "layout style paint" }}
        >
          {layerStars.map((star) => (
            <span
              key={star.id}
              className="absolute rounded-full"
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                background: `hsl(${star.hue}, 90%, 88%)`,
                boxShadow: `0 0 ${star.size * 2}px hsla(${star.hue}, 90%, 75%, 0.6)`,
                opacity: star.brightnessMin,
                animation: `star-twinkle ${star.twinkleDuration}s ease-in-out ${star.twinkleDelay}s infinite`,
                "--star-min": String(star.brightnessMin),
                "--star-max": String(star.brightnessMax),
                contain: "strict",
              } as React.CSSProperties}
            />
          ))}
        </div>
      ))}

      {/* Random shooting stars — each slot independently re-rolls params after each pass */}
      {Array.from({ length: shooterSlots }).map((_, i) => (
        <RandomShooter key={i} slot={i} />
      ))}

      {cursorAura && (
        <div
          ref={auraRef}
          className="absolute"
          style={{
            left: 0,
            top: 0,
            width: 520,
            height: 520,
            background: "radial-gradient(circle, rgba(0, 229, 255, 0.10) 0%, rgba(124, 92, 255, 0.05) 30%, transparent 60%)",
            filter: "blur(20px)",
            willChange: "transform",
            contain: "layout style paint",
          }}
        />
      )}
    </div>
  );
}

function randomShooterParams(slotSeed: number): ShooterParams {
  // Random start point — anywhere along the four edges (slightly off-screen)
  const edge = Math.floor(Math.random() * 4);
  let startX: number, startY: number;
  switch (edge) {
    case 0: startX = Math.random() * 100; startY = -8; break;     // top
    case 1: startX = 108; startY = Math.random() * 100; break;    // right
    case 2: startX = Math.random() * 100; startY = 108; break;    // bottom
    default: startX = -8; startY = Math.random() * 100; break;    // left
  }
  // Aim across the screen toward the opposite-ish quadrant
  const targetX = Math.random() * 100;
  const targetY = Math.random() * 100;
  // Add overshoot so it exits the opposite edge
  const dx = targetX - startX;
  const dy = targetY - startY;
  const overshoot = 1.3;
  const endX = startX + dx * overshoot;
  const endY = startY + dy * overshoot;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  return {
    id: Date.now() + slotSeed + Math.random(),
    startX,
    startY,
    endX,
    endY,
    angleDeg,
    duration: 1.0 + Math.random() * 1.4,    // 1.0 - 2.4s flight
    trailLen: 100 + Math.random() * 220,    // 100-320px tail
    hue: Math.random() < 0.85 ? 0 : 200,    // mostly white, occasional cyan tint (0=white via lightness)
  };
}

function RandomShooter({ slot }: { slot: number }) {
  const [params, setParams] = useState<ShooterParams | null>(null);
  const initialDelayRef = useRef<number>(slot * 4 + Math.random() * 6);

  // Schedule first shot
  useEffect(() => {
    const t = setTimeout(() => {
      setParams(randomShooterParams(slot));
    }, initialDelayRef.current * 1000);
    return () => clearTimeout(t);
  }, [slot]);

  const onAnimationEnd = useCallback(() => {
    const restWait = 4000 + Math.random() * 14000;  // 4-18s pause between shots
    setTimeout(() => {
      setParams(randomShooterParams(slot));
    }, restWait);
  }, [slot]);

  if (!params) return null;

  // Build the trail: gradient from transparent → bright head → fading tail
  const trailColor = params.hue === 0 ? "rgba(255,255,255,0.95)" : "rgba(0, 229, 255, 0.95)";
  const trailGlow = params.hue === 0 ? "rgba(255,255,255,0.5)" : "rgba(0, 229, 255, 0.5)";

  // Distance the element travels (in vw/vh units of motion)
  const travelDx = params.endX - params.startX;
  const travelDy = params.endY - params.startY;

  return (
    <span
      key={params.id}
      onAnimationEnd={onAnimationEnd}
      className="absolute"
      style={{
        left: `${params.startX}vw`,
        top: `${params.startY}vh`,
        width: `${params.trailLen}px`,
        height: 1.5,
        background: `linear-gradient(90deg, transparent 0%, ${trailColor} 80%, ${trailColor} 100%)`,
        filter: `drop-shadow(0 0 4px ${trailGlow}) drop-shadow(0 0 10px ${trailGlow})`,
        transformOrigin: "right center",
        transform: `rotate(${params.angleDeg}deg)`,
        animation: `random-shoot-${slot} ${params.duration}s cubic-bezier(0.22, 0.61, 0.36, 1) forwards`,
        willChange: "transform, opacity",
        contain: "strict",
        // Each shooter gets its own keyframes via inline style so dx/dy can vary
        "--dx": `${travelDx}vw`,
        "--dy": `${travelDy}vh`,
      } as React.CSSProperties}
    >
      {/* Inject per-instance keyframes via a style tag (cheap & isolated) */}
      <style jsx>{`
        @keyframes random-shoot-${slot} {
          0%   { transform: rotate(${params.angleDeg}deg) translateX(0); opacity: 0; }
          12%  { opacity: 1; }
          75%  { opacity: 1; }
          100% {
            transform: rotate(${params.angleDeg}deg) translateX(0) translate3d(${travelDx}vw, ${travelDy}vh, 0);
            opacity: 0;
          }
        }
      `}</style>
    </span>
  );
}
