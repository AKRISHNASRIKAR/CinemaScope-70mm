/* The finishes a share card can be printed in (Figma: Share card, rounds 5
   and 5b). Every design takes every finish.

     paper   — the ticket's CSS background
     ink     — text on the paper; accent — the rating
     label   — small labels, when not the ink
     edge    — a thin line round the ticket
     sheen   — a band of light laid over foil (mix-blend overlay)
     glow    — a coloured glow round the ticket
     photo   — CSS filter for the poster, still and backdrop
     wreath  — the laurels' colours, light to dark
     logo    — use the film's title logo (light) instead of type
     dark    — the paper is dark (for swatches and contrast) */

const BAND = "linear-gradient(115deg, transparent 38%, rgba(255,255,255,0.6) 47%, rgba(255,255,255,0.6) 53%, transparent 62%)";
const RAINBOW = (a) =>
  `linear-gradient(115deg, rgba(255,111,216,${a}), rgba(111,247,255,${a * 0.8}) 35%, rgba(255,243,111,${a * 0.9}) 65%, rgba(138,111,255,${a}))`;

export const FINISHES = {
  cream: {
    label: "Cream",
    paper: "#f3efe4",
    ink: "#141414",
    accent: "#7a5d15",
    wreath: ["#ffffff", "#ece6d6"],
  },
  gold: {
    label: "Black and gold",
    paper: "#111111",
    ink: "#ffffff",
    accent: "#c9a843",
    label2: "#c9a843",
    frame: "#c9a843",
    logo: true,
    dark: true,
    wreath: ["#f3d98b", "#c9a843", "#8f6f1f"],
  },
  holographic: {
    label: "Holographic",
    paper: "linear-gradient(120deg, #d9c2ff 0%, #a9f0de 28%, #ffe0a8 52%, #b5ccff 76%, #f7b9e9 100%)",
    ink: "#1d1a3a",
    accent: "#4a2ec0",
    edge: "rgba(255,255,255,0.7)",
    sheen: `${BAND}, ${RAINBOW(0.18)}`,
    photo: "saturate(1.15)",
    wreath: ["#e7d8ff", "#a9f0de", "#ffe0a8", "#b5ccff", "#f7b9e9"],
  },
  noir: {
    label: "Noir",
    paper: "linear-gradient(160deg, #2a2a2a, #0e0e0e)",
    ink: "#efefef",
    accent: "#ffffff",
    edge: "rgba(255,255,255,0.18)",
    photo: "grayscale(1) contrast(1.25)",
    dark: true,
    wreath: ["#ffffff", "#bdbdbd"],
  },
  prism: {
    label: "Prism",
    paper: "linear-gradient(135deg, #14263f 0%, #0a0f1a 45%, #24143a 100%)",
    ink: "#eaf2ff",
    accent: "#9ed0ff",
    edge: "rgba(160,210,255,0.45)",
    sheen: `${BAND}, ${RAINBOW(0.22)}`,
    photo: "saturate(1.1) hue-rotate(-12deg)",
    dark: true,
    wreath: ["#d8ecff", "#9ed0ff", "#c7a8ff"],
  },
  rose: {
    label: "Rose gold",
    paper: "linear-gradient(135deg, #f8ddd0 0%, #e3a999 50%, #c2806f 100%)",
    ink: "#3a1912",
    accent: "#8a2e2a",
    edge: "rgba(255,255,255,0.5)",
    sheen: BAND,
    photo: "sepia(0.18) saturate(1.05)",
    wreath: ["#fbe6dc", "#e3a999", "#c2806f"],
  },
  emerald: {
    label: "Emerald",
    paper: "linear-gradient(150deg, #14523f 0%, #0b3427 55%, #06211a 100%)",
    ink: "#eaf3ec",
    accent: "#e2cb82",
    edge: "rgba(226,203,130,0.35)",
    photo: "saturate(0.9) hue-rotate(8deg)",
    dark: true,
    wreath: ["#f0dfa6", "#e2cb82", "#a8904a"],
  },
  sepia: {
    label: "Sepia",
    paper: "linear-gradient(160deg, #efe3ca, #d9c59c)",
    ink: "#3b2b17",
    accent: "#6b3a1e",
    photo: "sepia(0.85) contrast(1.08)",
    wreath: ["#f3e8d0", "#d9c59c", "#b39a6a"],
  },
  neon: {
    label: "Neon",
    paper: "linear-gradient(160deg, #16092b, #0a0718)",
    ink: "#f7f0ff",
    accent: "#ff4fd8",
    edge: "rgba(255,79,216,0.9)",
    glow: "0 0 36px rgba(255,79,216,0.55), 0 0 12px rgba(255,79,216,0.6)",
    photo: "saturate(1.3) contrast(1.12)",
    dark: true,
    wreath: ["#ffc2f2", "#ff4fd8"],
  },
  silver: {
    label: "Silver foil",
    paper: "linear-gradient(120deg, #f4f5f7 0%, #bfc4cb 30%, #eef0f3 50%, #a7adb5 75%, #e2e5e9 100%)",
    ink: "#15171a",
    accent: "#15171a",
    edge: "rgba(255,255,255,0.7)",
    sheen: BAND,
    photo: "saturate(0.6)",
    wreath: ["#ffffff", "#c9ced5", "#9aa1aa"],
  },
};

export const finishOf = (id) => FINISHES[id] ?? FINISHES.cream;

/* The swatch in the finish picker: the paper itself. */
export const swatchStyle = (finish) => ({
  background: finish.paper,
  boxShadow: `inset 0 0 0 1.5px ${finish.frame ?? finish.edge ?? "rgba(0,0,0,0.12)"}`,
});
