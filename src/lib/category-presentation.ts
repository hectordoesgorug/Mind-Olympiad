const accents: Readonly<Record<string, { lightAccent: string; darkAccent: string }>> = {
  science: { lightAccent: "#2D7180", darkAccent: "#72D3E6" },
  history: { lightAccent: "#9A613D", darkAccent: "#E5A477" },
  "philosophy-society": { lightAccent: "#71588C", darkAccent: "#C6A1E9" },
  "general-knowledge": { lightAccent: "#397B67", darkAccent: "#79D7AE" },
  mathematics: { lightAccent: "#456DAD", darkAccent: "#96B8FF" },
  technology: { lightAccent: "#3B7888", darkAccent: "#79D5E5" },
  "language-literature": { lightAccent: "#9A5275", darkAccent: "#EE9DC4" },
  "arts-culture": { lightAccent: "#B46C4C", darkAccent: "#F5A985" },
  "sports-games": { lightAccent: "#876016", darkAccent: "#E5C36F" },
  "grand-tournament": { lightAccent: "#71669A", darkAccent: "#B9ABE8" },
};

export function categoryStyle(id: string): React.CSSProperties {
  const { lightAccent, darkAccent } = accents[id];
  return {
    "--subject": `light-dark(${lightAccent}, ${darkAccent})`,
    "--medallion": `url("/art/categories/${id}.webp")`,
  } as React.CSSProperties;
}
