"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock3, LogOut } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { getCategoryById } from "@/lib/catalog";
import { gameCategoryLabel, gameModeDefinitions, pointsByDifficulty } from "@/lib/game";
import type { GameMode } from "@/lib/game";

const modeLabels: Readonly<Record<GameMode, string>> = { standard: "Standard", "time-crunch": "Time Crunch", "one-piece": "One Piece", "no-choice": "No Choice" };
const letters = ["A", "B", "C", "D"] as const;

export function PlayScreen() {
  const router = useRouter();
  const { state, submit, timeout, advance, abandon, dismissSuggestion, enterResults } = useGame();
  const session = state.session;
  const [typedState, setTypedState] = useState({ key: "", value: "" });
  const [selectedState, setSelectedState] = useState<{ key: string; value: number | null }>({ key: "", value: null });
  const [showQuit, setShowQuit] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [errorState, setErrorState] = useState({ key: "", value: "" });
  const active = session?.status === "in-progress" && session.phase === "question";
  const question = session?.questions[session.currentQuestionIndex];
  const questionKey = session ? `${session.id}:${session.currentQuestionIndex}` : "";
  const typed = typedState.key === questionKey ? typedState.value : "";
  const selectedIndex = selectedState.key === questionKey ? selectedState.value : null;
  const error = errorState.key === questionKey ? errorState.value : "";
  const choices = useMemo(() => question?.choiceOrder ? question.choiceOrder.map((index) => question.question.choices[index]) : [], [question]);
  const category = session ? getCategoryById(session.categoryId) : undefined;
  const gameLabel = session ? gameCategoryLabel(session.categoryId) : "Game";
  const deadlineAt = active ? session.currentDeadlineAt : null;

  useEffect(() => {
    if (!active || !deadlineAt || !session || !question) return;
    const checkDeadline = () => {
      const remaining = new Date(deadlineAt).getTime() - Date.now();
      setSecondsLeft(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining <= 0) timeout(session.id, question.question.id);
    };
    checkDeadline();
    const timer = window.setInterval(checkDeadline, 200);
    document.addEventListener("visibilitychange", checkDeadline);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", checkDeadline); };
  }, [active, deadlineAt, question, session, timeout]);

  if (!session || !question || session.status === "abandoned") {
    return <AppShell title="Game unavailable" backHref="/" backLabel="Main menu"><section className="empty-state"><h1>There is no active game</h1><p>Start a game from the category setup screen. In-memory games cannot be recovered after a full page refresh.</p><Link className="button-link" href="/categories">Choose a category <ArrowRight aria-hidden="true" size={17} /></Link></section></AppShell>;
  }

  const feedback = session.phase === "feedback" ? state.feedback : null;
  const showAnswer = !!feedback && (!feedback.correct || feedback.timedOut);
  const answerFormat = gameModeDefinitions[session.mode].answerFormat;
  const finalQuestion = session.currentQuestionIndex === session.questions.length - 1;
  const feedbackChoice = (displayIndex: number) => {
    if (!feedback) return "";
    if (feedback.correctDisplayedChoiceIndex === displayIndex) return " is-correct";
    if (feedback.submittedDisplayedChoiceIndex === displayIndex && !feedback.correct) return " is-incorrect";
    return "";
  };

  function submitChoice(index: number) {
    if (!active || !question || !session) return;
    setSelectedState({ key: questionKey, value: index });
    if (!submit(question.question.id, session.currentQuestionIndex, { kind: "choice", displayedChoiceIndex: index })) setErrorState({ key: questionKey, value: "That answer could not be submitted. The active question may have changed." });
  }

  function submitTyped() {
    if (!active || !question || !session) return;
    if (!typed.trim()) { setErrorState({ key: questionKey, value: "Enter an answer before submitting." }); return; }
    if (!submit(question.question.id, session.currentQuestionIndex, { kind: "typed", text: typed })) setErrorState({ key: questionKey, value: "That answer could not be submitted. The active question may have changed." });
  }

  function next() {
    if (!session) return;
    if (session.status === "completed") {
      if (enterResults()) router.push("/result");
    } else if (advance()) {
      setTypedState({ key: "", value: "" });
      setSelectedState({ key: "", value: null });
    }
  }

  function confirmQuit() {
    if (abandon()) router.push("/");
    else setErrorState({ key: questionKey, value: "The active game could not be abandoned. Please try again." });
  }

  return (
    <AppShell title={gameLabel} backHref="/" backLabel="Main menu">
      <section className="play-container" aria-labelledby="question-prompt">
        <div className="play-topline"><div><p className="eyebrow">{category?.type === "grand-variant" ? "Grand Tournament" : category?.type === "subject-tournament" ? "Subject Tournament" : "Question bank"}</p><h1 className="play-title">{gameLabel}</h1></div><button className="quit-button" type="button" onClick={() => setShowQuit(true)}><LogOut aria-hidden="true" size={16} />Quit Game</button></div>
        <div className="play-meta"><span className="mode-pill">{modeLabels[session.mode]}</span><span>Question {session.currentQuestionIndex + 1} of {session.questions.length}</span><span>Score <strong>{session.earnedPoints}</strong> / {session.maximumPossiblePoints}</span></div>
        <div className="progress-track" role="progressbar" aria-label="Game progress" aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={session.currentQuestionIndex + (feedback ? 1 : 0)}><span style={{ width: `${((session.currentQuestionIndex + (feedback ? 1 : 0)) / session.questions.length) * 100}%` }} /></div>
        <article className="question-panel">
          <div className="question-heading"><span className={`difficulty-badge difficulty-${question.question.difficulty}`}>{question.question.difficulty}</span><span className="points-label">{pointsByDifficulty[question.question.difficulty]} points</span>{category?.type !== "ordinary-bank" && <span className="points-label question-origin">{getCategoryById(question.question.subcategoryId)?.name}</span>}{session.mode === "time-crunch" && active && <span className={`timer-badge${secondsLeft <= 3 ? " is-warning" : ""}`} role="timer" aria-live="off"><Clock3 aria-hidden="true" size={16} /><span>{secondsLeft} sec</span></span>}</div>
          <h2 className="question-prompt" id="question-prompt">{question.question.prompt}</h2>
          {answerFormat === "multiple-choice" ? <fieldset className="answer-grid" disabled={!active}><legend className="sr-only">Choose one answer</legend>{choices.map((choice, index) => <button className={`answer-choice${selectedIndex === index ? " is-selected" : ""}${feedbackChoice(index)}`} type="button" key={`${index}-${choice}`} aria-pressed={selectedIndex === index} onClick={() => submitChoice(index)}><span className="answer-letter">{letters[index]}</span><span>{choice}</span></button>)}</fieldset> : <form className="typed-answer-form" onSubmit={(event) => { event.preventDefault(); submitTyped(); }}><label htmlFor="typed-answer">Your answer</label><input id="typed-answer" autoComplete="off" value={typed} disabled={!active} onChange={(event) => { setTypedState({ key: questionKey, value: event.target.value }); setErrorState({ key: questionKey, value: "" }); }} /><button className="primary-button" type="submit" disabled={!active}>Submit Answer <ArrowRight aria-hidden="true" size={17} /></button></form>}
          {feedback && <section className={`answer-feedback${feedback.correct ? " feedback-correct" : " feedback-incorrect"}`} aria-live="polite" aria-atomic="true"><h3>{feedback.timedOut ? "Time is up" : feedback.correct ? "Correct answer" : "Not quite"}</h3><p>{feedback.timedOut ? "No points were awarded for this question." : feedback.correct ? `You earned ${feedback.pointsAwarded} points.` : `You earned 0 points. ${feedback.typedAnswer ? `Your answer: ${feedback.typedAnswer}.` : ""}`}</p>{showAnswer && <p className="canonical-answer">Correct answer: <strong>{feedback.canonicalAnswer}</strong></p>}</section>}
          {error && <p className="form-error" role="alert">{error}</p>}
        </article>
        {feedback && <div className="play-footer-actions">{state.suggestionVisible && <section className="expansion-suggestion" aria-label="Question bank expansion suggestion"><div><p className="eyebrow">A future option</p><h2>This bank may benefit from more variety</h2><p>You have encountered 5 or more questions from {state.session?.repeatTracking.responsibleSubcategoryIds.map((id) => getCategoryById(id)?.name ?? id).join(", ") || "this question bank"} in earlier games. A guided question-bank expansion workflow is planned; importing questions is not available yet.</p></div><button className="text-button" type="button" onClick={dismissSuggestion}>Dismiss</button></section>}<button className="primary-button next-question-button" type="button" onClick={next}>{finalQuestion ? "See Results" : "Next Question"} <ArrowRight aria-hidden="true" size={18} /></button></div>}
        {showQuit && <div className="dialog-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="quit-title"><h2 id="quit-title">Quit this game?</h2><p>Your recorded answers and encounter history will stay in memory for this app session. This game will be marked abandoned, not completed.</p><div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => setShowQuit(false)}>Keep Playing</button><button className="danger-button" type="button" onClick={confirmQuit}>Quit Game</button></div></section></div>}
      </section>
    </AppShell>
  );
}
