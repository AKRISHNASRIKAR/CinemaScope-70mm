import { useEffect, useRef } from "react";
import { useFestive, useSnowSetting } from "@/hooks/useFestive";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/* One flake per this many square pixels of window, up to MAX_FLAKES. */
const AREA_PER_FLAKE = 11000;
const MAX_FLAKES = 150;
/* A few flakes are drawn as six-armed crystals instead of dots. */
const CRYSTAL_SHARE = 0.07;

const makeFlake = (width, height, anywhere) => {
  const depth = Math.random() ** 2; // most flakes far away: small and slow
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -10,
    r: 0.6 + depth * 2,
    fall: 18 + depth * 46, // px per second
    sway: 6 + Math.random() * 18,
    swaySpeed: 0.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + depth * 0.55,
    crystal: Math.random() < CRYSTAL_SHARE,
  };
};

const drawCrystal = (context, x, y, size) => {
  context.beginPath();
  for (let arm = 0; arm < 3; arm++) {
    const angle = (arm * Math.PI) / 3 + Math.PI / 2;
    const dx = Math.cos(angle) * size;
    const dy = Math.sin(angle) * size;
    context.moveTo(x - dx, y - dy);
    context.lineTo(x + dx, y + dy);
  }
  context.stroke();
};

/**
 * Snowfall — snow drifting down over the whole site during the holiday
 * season. Under the navbar, never in the way of a click. Off when the visitor
 * prefers reduced motion or has switched snow off in the footer; paused while
 * the tab is hidden.
 */
const Snowfall = () => {
  const festive = useFestive();
  const wanted = useSnowSetting();
  const reduceMotion = useReducedMotion();
  const on = festive && wanted && !reduceMotion;
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!on) return undefined;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    const colour = getComputedStyle(document.documentElement).getPropertyValue("--color-festive-snow").trim() || "white";
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = 0;

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(makeFlake(width, height, true));
    };

    const draw = (now) => {
      const seconds = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      context.clearRect(0, 0, width, height);
      context.fillStyle = colour;
      context.strokeStyle = colour;
      context.lineWidth = 1;

      for (const flake of flakes) {
        flake.y += flake.fall * seconds;
        flake.phase += flake.swaySpeed * seconds;
        if (flake.y > height + 10) Object.assign(flake, makeFlake(width, height, false));
        const x = flake.x + Math.sin(flake.phase) * flake.sway;

        context.globalAlpha = flake.alpha;
        if (flake.crystal) {
          drawCrystal(context, x, flake.y, flake.r * 2.6 + 2);
        } else {
          context.beginPath();
          context.arc(x, flake.y, flake.r, 0, Math.PI * 2);
          context.fill();
        }
      }
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (frame || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [on]);

  return on ? <canvas ref={canvasRef} className="snowfall" aria-hidden /> : null;
};

export default Snowfall;
