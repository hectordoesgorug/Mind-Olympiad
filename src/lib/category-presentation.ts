import type { LucideIcon } from "lucide-react";
import { Atom, BookOpen, Brain, Calculator, Cpu, Globe, Landmark, Palette, Trophy, Users } from "lucide-react";

export interface CategoryPresentation {
  readonly icon: LucideIcon;
  readonly lightAccent: string;
  readonly darkAccent: string;
  readonly note: string;
}

export const categoryPresentation: Readonly<Record<string, CategoryPresentation>> = {
  science: { icon: Atom, lightAccent: "#2D7180", darkAccent: "#72D3E6", note: "Discover how the world works" },
  history: { icon: Landmark, lightAccent: "#9A613D", darkAccent: "#E5A477", note: "Explore people, places, and eras" },
  "philosophy-society": { icon: Brain, lightAccent: "#71588C", darkAccent: "#C6A1E9", note: "Think deeply about how we live" },
  "general-knowledge": { icon: Globe, lightAccent: "#397B67", darkAccent: "#79D7AE", note: "A little of everything" },
  mathematics: { icon: Calculator, lightAccent: "#456DAD", darkAccent: "#96B8FF", note: "Find patterns and solve problems" },
  technology: { icon: Cpu, lightAccent: "#3B7888", darkAccent: "#79D5E5", note: "Explore ideas shaping tomorrow" },
  "language-literature": { icon: BookOpen, lightAccent: "#9A5275", darkAccent: "#EE9DC4", note: "Words, stories, and expression" },
  "arts-culture": { icon: Palette, lightAccent: "#B46C4C", darkAccent: "#F5A985", note: "Creative works and traditions" },
  "sports-games": { icon: Trophy, lightAccent: "#876016", darkAccent: "#E5C36F", note: "Competition, play, and skill" },
  "grand-tournament": { icon: Users, lightAccent: "#71669A", darkAccent: "#B9ABE8", note: "A broad collection across subjects" },
};
