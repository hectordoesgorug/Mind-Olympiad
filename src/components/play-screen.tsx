"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Clock3, Flame, LogOut, Sparkles, X } from "lucide-react";
import { AdvancementCountdown } from "./advancement-countdown";
import { useAdvancement } from "./advancement-settings";
import { playSound, stopGameSound } from "@/lib/audio";
import { musicTrackForSession, setMusicTrack } from "@/lib/music";
import { appInfo } from "@/lib/app-info";
import { categoryStyle } from "@/lib/category-presentation";
import { AppShell, LaurelMark } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { ExpansionSuggestion } from "@/components/expansion-suggestion";
import { resumable, sessionHref, validSessionId } from "@/lib/persistence/model";
import { getCategoryById } from "@/lib/catalog";
import { gameCategoryLabel, gameModeDefinitions, pointsByDifficulty } from "@/lib/game";
import { currentStreak, streakMessages } from "@/lib/game/streak";
import type { GameMode } from "@/lib/game";

const modeLabels: Readonly<Record<GameMode, string>> = { standard: "Standard", "time-crunch": "Time Crunch", "one-piece": "One Piece", "no-choice": "No Choice" };
const letters = ["A", "B", "C", "D"] as const;

function QuestionTimer({ quiet, deadline, sessionId, questionId, onCommit }: { quiet: boolean; onCommit: () => void; deadline: number; sessionId: string; questionId: string }) {
  const { ready, timeout } = useGame();
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

  const previous = useRef(secondsLeft);
  useLayoutEffect(() => {
    const changed = previous.current !== secondsLeft;
    previous.current = secondsLeft;
    if (changed && ready && !quiet && secondsLeft > 0 && secondsLeft <= 5) void playSound("urgency-tick");
  }, [secondsLeft, ready, quiet]);

  useEffect(() => {
    let timer: number | undefined;
    function checkDeadline() {
      window.clearTimeout(timer);
      const remaining = deadline - Date.now();
      const seconds = Math.max(0, Math.ceil(remaining / 1000));
      setSecondsLeft(seconds);
      if (remaining <= 0) {
        if (ready) void timeout(sessionId, questionId).then((saved) => { if (saved) onCommit(); });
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
  }, [deadline, questionId, ready, sessionId, timeout, onCommit]);

  return <span className={`timer-badge${secondsLeft <= 5 ? " is-warning" : ""}`} role="timer" aria-live="off"><Clock3 aria-hidden="true" size={16} /><span>{secondsLeft} sec</span>{secondsLeft > 0 && secondsLeft <= 5 && <span className="timer-edge" aria-hidden="true" />}</span>;
}

export function PlayScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, status, ready, submit, advance, abandon, dismissSuggestion, enterResults } = useGame();
  const requested = params.getAll("session");
  const matches = requested.length === 0 || (requested.length === 1 && validSessionId(requested[0]) && requested[0] === state.session?.id);
  const session = matches && state.session && resumable(state.session) ? state.session : null;
  const musicTrack = musicTrackForSession(session);
  useEffect(() => { setMusicTrack(musicTrack); }, [musicTrack]);
  const [typedState, setTypedState] = useState({ key: "", value: "" });
  const quitDialog = useRef<HTMLDialogElement>(null);
  const [errorState, setErrorState] = useState({ key: "", value: "" });
  const active = session?.status === "in-progress" && session.phase === "question";
  const question = session?.questions[session.currentQuestionIndex];
  const questionKey = session ? `${session.id}:${session.currentQuestionIndex}` : "";
  const { manual } = useAdvancement();
  const [outcomeKey, setOutcomeKey] = useState("");
  if (outcomeKey && (outcomeKey !== questionKey || status === "error")) setOutcomeKey("");
  const [freshKey, setFreshKey] = useState("");
  if (freshKey && (manual || status === "error" || freshKey !== questionKey)) setFreshKey("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const onCommit = useCallback(() => {
    if (document.hidden) return;
    setOutcomeKey(questionKey);
    if (!manual) setFreshKey(questionKey);
  }, [manual, questionKey]);
  const feedback = session?.phase === "feedback" ? state.feedback : null;
  const freshOutcome = !!feedback && outcomeKey === questionKey;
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
    void playSound("next-question");
    prompt.focus({ preventScroll: true });
    const panel = prompt.closest("article");
    panel?.classList.add("question-enter");
    if (panel && (panel.getBoundingClientRect().top < 0 || prompt.getBoundingClientRect().bottom > window.innerHeight)) {
      panel.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [questionKey]);

  // Sample motion at the transition. Changing the preference can stop an entrance, never start one.
  useLayoutEffect(() => {
    const panel = promptRef.current?.closest("article");
    if (!panel || (!freshOutcome && !panel.classList.contains("question-enter"))) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => panel.classList.remove("question-enter", "outcome-enter");
    if (reduced.matches) {
      stop();
      return;
    }
    if (freshOutcome) panel.classList.add("outcome-enter");
    reduced.addEventListener("change", stop);
    return () => {
      reduced.removeEventListener("change", stop);
      stop();
    };
  }, [questionKey, freshOutcome]);

  const streak = session ? currentStreak(session.answers) : 0;
  const milestone = freshOutcome && feedback.correct ? streakMessages[streak] : undefined;
  const heard = useRef("");
  useLayoutEffect(() => {
    if (!freshOutcome || heard.current === questionKey) return;
    heard.current = questionKey;
    if (!dialogOpen) void playSound(feedback.timedOut ? "timeout" : milestone ? "streak" : feedback.correct ? "correct" : "incorrect");
  }, [freshOutcome, questionKey, feedback, milestone, dialogOpen]);

  useLayoutEffect(() => stopGameSound, [session?.id]);

  if (!session || !question || session.status === "abandoned") {
    return <AppShell title="Game unavailable" backHref="/" backLabel="Main menu"><StorageNotice />{status === "ready" && <section className="empty-state"><h1>There is no active game</h1><p>The requested game is missing or no longer resumable. Check your saved history or choose a category.</p><Link className="button-link" href="/categories">Choose a category <ArrowRight aria-hidden="true" size={17} /></Link></section>}</AppShell>;
  }

  const showAnswer = !!feedback && (!feedback.correct || feedback.timedOut);
  const answerFormat = gameModeDefinitions[session.mode].answerFormat;
  const finalQuestion = session.currentQuestionIndex === session.questions.length - 1;
  const completed = session.currentQuestionIndex + (feedback ? 1 : 0);
  const bank = getCategoryById(question.question.subcategoryId);
  const subject = bank?.parentId ?? "grand-tournament";
  const stacked = choices.some((choice) => choice.length > 80);

  async function submitChoice(index: number) {
    if (!ready || !active || !question || !session) return;
    if (await submit(session.id, question.question.id, session.currentQuestionIndex, { kind: "choice", displayedChoiceIndex: index })) onCommit();
  }

  async function submitTyped() {
    if (!ready || !active || !question || !session) return;
    if (!typed.trim()) { setErrorState({ key: questionKey, value: "Enter an answer before submitting." }); return; }
    if (await submit(session.id, question.question.id, session.currentQuestionIndex, { kind: "typed", text: typed })) onCommit();
  }

  async function next() {
    if (!session || !ready || nextQuestionKey.current) return;
    if (session.status === "completed") {
      const from = location.pathname + location.search;
      if (await enterResults(session.id) && location.pathname + location.search === from) router.push(sessionHref("result", session.id));
    } else {
      nextQuestionKey.current = `${session.id}:${session.currentQuestionIndex + 1}`;
      if (await advance(session.id, session.currentQuestionIndex)) setTypedState({ key: "", value: "" });
      else nextQuestionKey.current = null;
    }
  }

  function keepPlaying() {
    quitDialog.current?.close();
    setDialogOpen(false);
  }

  async function confirmQuit() {
    if (!session || !ready) return;
    if (await abandon(session.id)) router.push("/");
    else keepPlaying();
  }

  return (
    <div className="play-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="play-topline">
        <Link className="brand-lockup" href="/" aria-label="Main menu"><LaurelMark />{appInfo.wordmark}</Link>
        <button className="quit-button" type="button" disabled={!ready || session.status !== "in-progress"} onClick={() => { setDialogOpen(true); quitDialog.current?.showModal(); }}>
          <LogOut aria-hidden="true" size={16} />Quit Game
        </button>
      </header>
      <main className="play-container" id="main-content" style={categoryStyle(subject)}>
        <StorageNotice announceOnlyWhileSaving />
        <div className="play-hud">
          <div className="play-context">
            <span className="medallion" aria-hidden="true" />
            <h1>{gameLabel}</h1>
            <span className="mode-pill">{modeLabels[session.mode]}</span>
          </div>
          <div className="play-meta">
            <span>Question {session.currentQuestionIndex + 1} of {session.questions.length}</span>
            <span className={streak ? "streak is-active" : "streak"} role="img" aria-label={`Streak: ${streak} consecutive correct answers`}>
              <Flame aria-hidden="true" size={16} /><span>{streak}</span>
            </span>
            <span>Score <strong>{session.earnedPoints}</strong> / {session.maximumPossiblePoints}</span>
          </div>
          <div className="progress-track" role="progressbar" aria-label="Game progress" aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={completed}>
            <span style={{ width: `${(completed / session.questions.length) * 100}%` }} />
          </div>
        </div>
        <article key={questionKey} className="question-panel" aria-labelledby="question-prompt">
          <div className="question-heading">
            <span className={`difficulty-badge difficulty-${question.question.difficulty}`}>{question.question.difficulty}</span>
            <span className="points-label">{pointsByDifficulty[question.question.difficulty]} points</span>
            {deadlineAt && <QuestionTimer quiet={dialogOpen} onCommit={onCommit} key={`${questionKey}:${deadlineAt}`} deadline={Date.parse(deadlineAt)} sessionId={session.id} questionId={question.question.id} />}
          </div>
          {category?.type !== "ordinary-bank" && <p className="question-origin">{bank?.name}</p>}
          <h2 ref={promptRef} tabIndex={-1} className="question-prompt" id="question-prompt">{question.question.prompt}</h2>
          {answerFormat === "multiple-choice" ? (
            <fieldset className={stacked ? "answer-grid stacked" : "answer-grid"} disabled={!active || !ready}>
              <legend className="sr-only">Choose one answer</legend>
              {choices.map((choice, index) => {
                const correct = feedback?.correctDisplayedChoiceIndex === index;
                const incorrect = selectedIndex === index && !correct;
                return (
                  <button className={`answer-choice${correct ? " is-correct" : incorrect ? " is-incorrect" : ""}`} type="button" key={index} aria-pressed={selectedIndex === index} onClick={() => submitChoice(index)}>
                    <span className="answer-letter">
                      {letters[index]}
                      {correct && <Check role="img" aria-label="Correct" size={16} />}
                      {incorrect && <X role="img" aria-label="Incorrect" size={16} />}
                    </span>
                    <span>{choice}</span>
                  </button>
                );
              })}
            </fieldset>
          ) : <form className="typed-answer-form" onSubmit={(event) => { event.preventDefault(); submitTyped(); }}><label htmlFor="typed-answer">Your answer</label><input id="typed-answer" autoComplete="off" value={typed} disabled={!active || !ready} onChange={(event) => { setTypedState({ key: questionKey, value: event.target.value }); setErrorState({ key: questionKey, value: "" }); }} /><button className="primary-button" type="submit" disabled={!active || !ready}>Submit Answer <ArrowRight aria-hidden="true" size={17} /></button></form>}
          <div aria-live="polite" aria-atomic="true">
            {feedback && (
              <section tabIndex={-1} className={`answer-feedback ${feedback.timedOut ? "feedback-timeout" : feedback.correct ? "feedback-correct" : "feedback-incorrect"}`}>
                <h3>{feedback.timedOut ? "Time is up" : feedback.correct ? "Correct answer" : "Not quite"}</h3>
                <div className="feedback-reward">
                  {feedback.correct ? <strong className="points-gain">+{feedback.pointsAwarded} points</strong> : <p>You earned 0 points.</p>}
                  {milestone && <span className="streak-message"><Sparkles aria-hidden="true" size={16} />{milestone}</span>}
                </div>
                {feedback.typedAnswer && <p>Your answer: {feedback.typedAnswer}</p>}
                {showAnswer && <p className={answerFormat === "multiple-choice" ? "sr-only" : "canonical-answer"}>Correct answer: <strong>{feedback.canonicalAnswer}</strong></p>}
              </section>
            )}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </article>
        {feedback && (
          <div className="play-footer-actions">
            {state.suggestionVisible && <ExpansionSuggestion bankIds={session.repeatTracking.responsibleSubcategoryIds} ready={ready} dismiss={() => void dismissSuggestion(session.id)} />}
            {manual ? (
              <button className="primary-button next-question-button" type="button" disabled={!ready} onClick={() => void next()}>
                {finalQuestion ? "See Results" : "Next Question"}
              </button>
            ) : status === "ready" && (
              <AdvancementCountdown key={freshKey || questionKey + ":restored"} final={finalQuestion} ready={ready} dialogOpen={dialogOpen}
                startPaused={freshKey !== questionKey || state.suggestionVisible} advance={next} />
            )}
          </div>
        )}
        <dialog className="confirmation-dialog" ref={quitDialog} onCancel={() => setDialogOpen(false)} aria-labelledby="quit-title">
          <h2 id="quit-title">Quit this game?</h2>
          <p>Your recorded answers and encounter history will remain saved in this browser. This game will be marked abandoned, not completed.</p>
          <div className="dialog-actions">
            <button className="secondary-button" type="button" onClick={keepPlaying}>Keep Playing</button>
            <button className="danger-button" type="button" disabled={!ready} onClick={() => void confirmQuit()}>Quit Game</button>
          </div>
        </dialog>
      </main>
    </div>
  );
}
