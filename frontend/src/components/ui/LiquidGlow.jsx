import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/* Drawn at a fraction of the screen's pixels and stretched: the colours are
   soft anyway, and it keeps the work small. */
const RESOLUTION = 0.25;
const FPS = 30;

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/* Domain-warped noise: noise fed through noise twice, so the colours fold
   into each other like ink in water. */
const FRAGMENT = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uInkA;
uniform vec3 uInkB;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  float m = step(a.y, a.x);
  vec2 o = vec2(m, 1.0 - m);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbm(vec2 p) {
  float f = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    f += amp * noise(p);
    p *= 2.0;
    amp *= 0.5;
  }
  return f;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.0) * 0.62;
  float t = uTime * 0.045;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 1.8 * q + vec2(1.7, 9.2) + 0.7 * t), fbm(p + 1.8 * q + vec2(8.3, 2.8) - 0.6 * t));
  float f = fbm(p + 1.6 * r);

  float a = smoothstep(-0.1, 0.4, f);
  float b = smoothstep(-0.06, 0.36, r.x);
  vec3 colour = uBase;
  colour = mix(colour, uInkA, a * 0.9);
  colour = mix(colour, uInkB, b * 0.85 * (1.0 - a * 0.55));
  colour += 0.1 * smoothstep(0.3, 0.6, f);
  gl_FragColor = vec4(colour, 1.0);
}
`;

const rgb = (value) => {
  const hex = value.trim().replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return [0, 0, 0];
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
};

function startShader(canvas, { animate }) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl || gl.isContextLost()) return null;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    if (import.meta.env.DEV) console.warn("LiquidGlow:", gl.getShaderInfoLog(shader));
    return null;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name) => gl.getUniformLocation(program, name);
  const style = getComputedStyle(canvas);
  gl.uniform3fv(uniform("uBase"), rgb(style.getPropertyValue("--glow-base")));
  gl.uniform3fv(uniform("uInkA"), rgb(style.getPropertyValue("--glow-ink-a")));
  gl.uniform3fv(uniform("uInkB"), rgb(style.getPropertyValue("--glow-ink-b")));
  const uRes = uniform("uRes");
  const uTime = uniform("uTime");

  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * RESOLUTION));
    const height = Math.max(1, Math.round(canvas.clientHeight * RESOLUTION));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(uRes, width, height);
  };

  let frame = 0;
  let last = 0;
  let visible = true;
  // Starts part-way in, so the first frame is already swirled.
  const began = performance.now() - 40000;
  const draw = (now) => {
    frame = 0;
    if (now - last >= 1000 / FPS) {
      last = now;
      resize();
      gl.uniform1f(uTime, (now - began) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (animate && visible && !document.hidden) frame = requestAnimationFrame(draw);
  };
  const wake = () => {
    if (!frame && animate && visible && !document.hidden) frame = requestAnimationFrame(draw);
  };

  // Paused while the tab is hidden or the glow is scrolled away.
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  const onResize = () => (animate ? wake() : draw(performance.now() + 1000));
  window.addEventListener("resize", onResize);
  draw(performance.now() + 1000);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("resize", onResize);
    // The context is left for the browser to collect: losing it here would
    // also break a remount of the same canvas (React does that in development).
  };
}

/**
 * LiquidGlow — the search page's background: two colours slowly folding
 * into each other over the dark page (red and green in the holiday season,
 * gold and blue otherwise), fading out further down. Without WebGL it falls
 * back to the soft drifting lights in .search-glow. Still for reduced motion.
 */
const LiquidGlow = ({ festive }) => {
  const canvasRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const stop = startShader(canvas, { animate: !reduceMotion });
    if (!stop) setFallback(true);
    return stop ?? undefined;
  }, [reduceMotion, festive]);

  return (
    <div className={`search-glow ${festive ? "is-festive" : ""} ${fallback ? "" : "has-liquid"}`} aria-hidden>
      {fallback ? (
        <>
          <span />
          <span />
          <span />
        </>
      ) : (
        <canvas ref={canvasRef} className="search-liquid" />
      )}
    </div>
  );
};

export default LiquidGlow;
