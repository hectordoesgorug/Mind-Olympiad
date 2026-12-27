"use client";

import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { useGame } from "@/components/game-provider";
import { gameCategoryLabel } from "@/lib/game";
import { resumable, sessionHref } from "@/lib/persistence/model";
import { StorageNotice } from "@/components/storage-notice";

export function ResumeCard() {
  const { state, status } = useGame();
  const session = state.session;
  if (status !== "ready") return <StorageNotice />;
  if (!session || !resumable(session)) return null;
  const label = gameCategoryLabel(session.categoryId);
  const answered = session.answers.length;
  return <section className="resume-panel" aria-labelledby="resume-title"><div className="resume-mark"><Play aria-hidden="true" size={19} /></div><div className="resume-copy"><p className="eyebrow">{session.status === "completed" ? "Final feedback ready" : "Game in progress"}</p><h2 id="resume-title">Resume {label}</h2><p>{answered} of {session.questions.length} questions answered · {session.mode === "time-crunch" ? "Time Crunch" : session.mode === "one-piece" ? "One Piece" : session.mode === "no-choice" ? "No Choice" : "Standard"}</p></div><Link className="resume-link" href={sessionHref("play", session.id)}>Resume <ArrowRight aria-hidden="true" size={17} /></Link></section>;
}
