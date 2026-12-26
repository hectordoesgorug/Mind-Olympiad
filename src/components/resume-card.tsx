"use client";

import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { useGame } from "@/components/game-provider";
import { getCategoryById } from "@/lib/catalog";

export function ResumeCard() {
  const { state } = useGame();
  const session = state.session;
  if (!session || session.status !== "in-progress") return null;
  const category = getCategoryById(session.categoryId);
  const answered = session.answers.length;
  return <section className="resume-panel" aria-labelledby="resume-title"><div className="resume-mark"><Play aria-hidden="true" size={19} /></div><div className="resume-copy"><p className="eyebrow">Game in progress</p><h2 id="resume-title">Resume {category?.name ?? "your game"}</h2><p>{answered} of {session.questions.length} questions answered · {session.mode === "time-crunch" ? "Time Crunch" : session.mode === "one-piece" ? "One Piece" : session.mode === "no-choice" ? "No Choice" : "Standard"}</p></div><Link className="resume-link" href="/play">Resume <ArrowRight aria-hidden="true" size={17} /></Link></section>;
}
