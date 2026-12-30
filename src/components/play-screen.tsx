"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Clock3, LogOut } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { ExpansionSuggestion } from "@/components/expansion-suggestion";
import { resumable, sessionHref, validSessionId } from "@/lib/persistence/model";
import { getCategoryById } from "@/lib/catalog";
import { gameCategoryLabel, gameModeDefinitions, pointsByDifficulty } from "@/lib/game";
import type { GameMode } from "@/lib/game";

const modeLabels: Readonly<Record<GameMode, string>> = { standard: "Standard", "time-crunch": "Time Crunch", "one-piece": "One Piece", "no-choice": "No Choice" };
const letters = ["A", "B", "C", "D"] as const;

function QuestionTimer({ deadline, sessionId, questionId }: { deadline: number; sessionId: string; questionId: string }) {
  const { ready, timeout } = useGame();
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

  useEffect(() => {
    let timer: number | undefined;
    function checkDeadline() {
      window.clearTimeout(timer);
      const remaining = deadline - Date.now();
      const seconds = Math.max(0, Math.ceil(remaining / 1000));
      setSecondsLeft(seconds);
      if (remaining <= 0) {
        if (ready) void timeout(sessionId, questionId);
        return;
      }
      // Recalculate from the deadline even if the last callback ran late.
      timer = window.setTimeout(checkDeadline, remaining - (seconds - 1) * 1000);
    }
    checkDeadline();
    document.addEventListener("visibilitychange", checkDeadline);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkDeadline);
    };
  }, [deadline, questionId, ready, sessionId, timeout]);

  return <span className={`timer-badge${secondsLeft <= 3 ? " is-warning" : ""}`} role="timer" aria-live="off"><Clock3 aria-hidden="true" size={16} /><span>{secondsLeft} sec</span></span>;
}

export function PlayScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, status, ready, submit, advance, abandon, dismissSuggestion, enterResults } = useGame();
  const requested = params.getAll("session");
  const matches = requested.length === 0 || (requested.length === 1 && validSessionId(requested[0]) && requested[0] === state.session?.id);
  const session = matches && state.session && resumable(state.session) ? state.session : null;
  const [typedState, setTypedState] = useState({ key: "", value: "" });
  const [showQuit, setShowQuit] = useState(false);
  const [errorState, setErrorState] = useState({ key: "", value: "" });
  const active = session?.status === "in-progress" && session.phase === "question";
  const question = session?.questions[session.currentQuestionIndex];
  const questionKey = session ? `${session.id}:${session.currentQuestionIndex}` : "";
  const feedback = session?.phase === "feedback" ? state.feedback : null;
  const typed = feedback?.typedAnswer ?? (typedState.key === questionKey ? typedState.value : "");
  const selectedIndex = feedback?.submittedDisplayedChoiceIndex ?? null;
  const error = errorState.key === questionKey ? errorState.value : "";
  const choices = useMemo(() => question?.choiceOrder ? question.choiceOrder.map((index) => question.question.choices[index]) : [], [question]);
  const category = session ? getCategoryById(session.categoryId) : undefined;
  const gameLabel = session ? gameCategoryLabel(session.categoryId) : "Game";
  const deadlineAt = active ? session.currentDeadlineAt : null;
  const promptRef = useRef<HTMLHeadingElement>(null);
  const nextQuestionKey = useRef<string | null>(null);

  useLayoutEffect(() => {
    const prompt = promptRef.current;
    if (!prompt || nextQuestionKey.current !== questionKey) return;
    nextQuestionKey.current = null;
    prompt.focus({ preventScroll: true });
    const panel = prompt.closest("article");
    if (panel && (panel.getBoundingClientRect().top < 0 || prompt.getBoundingClientRect().bottom > window.innerHeight)) {
      panel.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [questionKey]);

  if (!session || !question || session.status === "abandoned") {
    return <AppShell title="Game unavailable" backHref="/" backLabel="Main menu"><StorageNotice />{status === "ready" && <section className="empty-state"><h1>There is no active game</h1><p>The requested game is missing or no longer resumable. Check your saved history or choose a category.</p><Link className="button-link" href="/categories">Choose a category <ArrowRight aria-hidden="true" size={17} /></Link></section>}</AppShell>;
  }

  const showAnswer = !!feedback && (!feedback.correct || feedback.timedOut);
  const answerFormat = gameModeDefinitions[session.mode].answerFormat;
  const finalQuestion = session.currentQuestionIndex === session.questions.length - 1;
  const feedbackChoice = (displayIndex: number) => {
    if (!feedback) return "";
    if (feedback.correctDisplayedChoiceIndex === displayIndex) return " is-correct";
    if (feedback.submittedDisplayedChoiceIndex === displayIndex && !feedback.correct) return " is-incorrect";
    return "";
  };

  async function submitChoice(index: number) {
    if (!ready || !active || !question || !session) return;
    await submit(session.id, question.question.id, session.currentQuestionIndex, { kind: "choice", displayedChoiceIndex: index });
  }

  async function submitTyped() {
    if (!ready || !active || !question || !session) return;
    if (!typed.trim()) { setErrorState({ key: questionKey, value: "Enter an answer before submitting." }); return; }
    await submit(session.id, question.question.id, session.currentQuestionIndex, { kind: "typed", text: typed });
  }

  async function next() {
    if (!session || !ready || nextQuestionKey.current) return;
    if (session.status === "completed") {
      if (await enterResults(session.id)) router.push(sessionHref("result", session.id));
    } else {
      nextQuestionKey.current = `${session.id}:${session.currentQuestionIndex + 1}`;
      if (await advance(session.id, session.currentQuestionIndex)) setTypedState({ key: "", value: "" });
      else nextQuestionKey.current = null;
    }
  }

  async function confirmQuit() {
    if (!session || !ready) return;
    if (await abandon(session.id)) router.push("/");
    else setShowQuit(false);
  }

  return (
    <AppShell title={gameLabel} backHref="/" backLabel="Main menu">
      <StorageNotice announceOnlyWhileSaving />
      <section className="play-container" aria-labelledby="question-prompt">
        <div className="play-topline"><div><p className="eyebrow">{category?.type === "grand-variant" ? "Grand Tournament" : category?.type === "subject-tournament" ? "Subject Tournament" : "Question bank"}</p><h1 className="play-title">{gameLabel}</h1></div><button className="quit-button" type="button" disabled={!ready || session.status !== "in-progress"} onClick={() => setShowQuit(true)}><LogOut aria-hidden="true" size={16} />Quit Game</button></div>
        <div className="play-meta"><span className="mode-pill">{modeLabels[session.mode]}</span><span>Question {session.currentQuestionIndex + 1} of {session.questions.length}</span><span>Score <strong>{session.earnedPoints}</strong> / {session.maximumPossiblePoints}</span></div>
        <div className="progress-track" role="progressbar" aria-label="Game progress" aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={session.currentQuestionIndex + (feedback ? 1 : 0)}><span style={{ width: `${((session.currentQuestionIndex + (feedback ? 1 : 0)) / session.questions.length) * 100}%` }} /></div>
        <article className="question-panel">
          <div className="question-heading"><span className={`difficulty-badge difficulty-${question.question.difficulty}`}>{question.question.difficulty}</span><span className="points-label">{pointsByDifficulty[question.question.difficulty]} points</span>{category?.type !== "ordinary-bank" && <span className="points-label question-origin">{getCategoryById(question.question.subcategoryId)?.name}</span>}
            {deadlineAt && <QuestionTimer key={`${questionKey}:${deadlineAt}`} deadline={Date.parse(deadlineAt)} sessionId={session.id} questionId={question.question.id} />}
          </div>
          <h2 ref={promptRef} tabIndex={-1} className="question-prompt" id="question-prompt">{question.question.prompt}</h2>
          {answerFormat === "multiple-choice" ? <fieldset className="answer-grid" disabled={!active || !ready}><legend className="sr-only">Choose one answer</legend>{choices.map((choice, index) => <button className={`answer-choice${selectedIndex === index ? " is-selected" : ""}${feedbackChoice(index)}`} type="button" key={`${index}-${choice}`} aria-pressed={selectedIndex === index} onClick={() => submitChoice(index)}><span className="answer-letter">{letters[index]}</span><span>{choice}</span></button>)}</fieldset> : <form className="typed-answer-form" onSubmit={(event) => { event.preventDefault(); submitTyped(); }}><label htmlFor="typed-answer">Your answer</label><input id="typed-answer" autoComplete="off" value={typed} disabled={!active || !ready} onChange={(event) => { setTypedState({ key: questionKey, value: event.target.value }); setErrorState({ key: questionKey, value: "" }); }} /><button className="primary-button" type="submit" disabled={!active || !ready}>Submit Answer <ArrowRight aria-hidden="true" size={17} /></button></form>}
          {feedback && <section className={`answer-feedback${feedback.correct ? " feedback-correct" : " feedback-incorrect"}`} aria-live="polite" aria-atomic="true"><h3>{feedback.timedOut ? "Time is up" : feedback.correct ? "Correct answer" : "Not quite"}</h3><p>{feedback.timedOut ? "No points were awarded for this question." : feedback.correct ? `You earned ${feedback.pointsAwarded} points.` : `You earned 0 points. ${feedback.typedAnswer ? `Your answer: ${feedback.typedAnswer}.` : ""}`}</p>{showAnswer && <p className="canonical-answer">Correct answer: <strong>{feedback.canonicalAnswer}</strong></p>}</section>}
          {error && <p className="form-error" role="alert">{error}</p>}
        </article>
        {feedback && <div className="play-footer-actions">{state.suggestionVisible && <ExpansionSuggestion bankIds={session.repeatTracking.responsibleSubcategoryIds} ready={ready} dismiss={() => void dismissSuggestion(session.id)} />}<button className="primary-button next-question-button" type="button" disabled={!ready} onClick={() => void next()}>{finalQuestion ? "See Results" : "Next Question"} <ArrowRight aria-hidden="true" size={18} /></button></div>}
        {showQuit && <div className="dialog-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="quit-title"><h2 id="quit-title">Quit this game?</h2><p>Your recorded answers and encounter history will remain saved in this browser. This game will be marked abandoned, not completed.</p><div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => setShowQuit(false)}>Keep Playing</button><button className="danger-button" type="button" disabled={!ready} onClick={() => void confirmQuit()}>Quit Game</button></div></section></div>}
      </section>
    </AppShell>
  );
}
