"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import { getOrderedMainCategories, getOrdinaryQuestionBanks } from "@/lib/catalog";
import { MINIMUM_QUESTIONS_PER_BUCKET, NATIVE_TARGET_QUESTIONS_PER_BUCKET, calculateQuestionCoverage, questionDifficulties, validateQuestionPack, type QuestionPackValidation } from "@/lib/questions";
import { personalQuestionPack } from "@/lib/questions/expansion";
import { downloadJson, packFileLimit, readJsonFile } from "@/lib/persistence/files";
import { NativeNotice } from "./native-notice";
import { useGame } from "./game-provider";

const ordinary = getOrdinaryQuestionBanks();
const categories = getOrderedMainCategories().filter((category) => ordinary.some((bank) => bank.parentId === category.id));

export function QuestionBankSettings() {
  const { snapshot, nativeBank: bank, status, ready, importQuestions, exportSnapshot } = useGame();
  const [review, setReview] = useState<{ result: QuestionPackValidation; revision: number } | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const coverage = useMemo(() => !bank ? null : snapshot.personalQuestions.length
    ? calculateQuestionCoverage(bank.questions, snapshot.personalQuestions) : bank.coverage, [bank, snapshot.personalQuestions]);

  async function inspect(file: File) {
    if (!bank) return;
    setReading(true); setReview(null); setMessage(null);
    try {
      const result = validateQuestionPack(await readJsonFile(file, packFileLimit), bank.questions, snapshot.personalQuestions);
      if (!result.validPackEnvelope) { setMessage({ text: result.issues[0].message, error: true }); return; }
      setReview({ result, revision: snapshot.metadata.revision });
    } catch (error) { setMessage({ text: error instanceof Error ? error.message : "Question pack could not be reviewed.", error: true }); }
    finally { setReading(false); }
  }

  async function confirmImport() {
    if (!review || !review.result.acceptedQuestions.length) return;
    const count = review.result.acceptedQuestions.length;
    if (await importQuestions(review.result.acceptedQuestions, review.revision)) setMessage({ text: `Imported ${count} personal question${count === 1 ? "" : "s"}.`, error: false });
    else setMessage({ text: "Import did not complete. Refresh saved state and review the file again.", error: true });
    setReview(null);
  }

  async function exportBank() {
    setMessage(null);
    const saved = await exportSnapshot();
    if (!saved) { setMessage({ text: "Saved questions could not be read.", error: true }); return; }
    if (!saved.personalQuestions.length) { setMessage({ text: "There are no personal questions to export.", error: false }); return; }
    try {
      downloadJson(personalQuestionPack(saved.personalQuestions), `mind-olympiad-personal-${new Date().toISOString().slice(0, 10)}.json`, packFileLimit);
      setMessage({ text: "Personal bank export prepared.", error: false });
    } catch (error) { setMessage({ text: error instanceof Error ? error.message : "Personal bank could not be exported.", error: true }); }
  }

  return <section id="question-bank" className="settings-panel data-panel" aria-labelledby="bank-settings-title">
    <div className="settings-panel-heading"><span className="settings-icon"><BookOpen aria-hidden="true" size={22} /></span><span><h2 id="bank-settings-title">Question Bank</h2><p>Manage your personal collection and review coverage.</p></span></div>
    <NativeNotice />
    {status === "ready" && coverage && <>
      <dl className="data-counts"><div><dt>Native questions</dt><dd>{coverage.native.totalValidQuestions}</dd></div><div><dt>Personal questions (stored)</dt><dd>{coverage.personal.totalValidQuestions}</dd></div><div><dt>Combined questions (playable)</dt><dd>{coverage.combined.totalValidQuestions}</dd></div></dl>
      {coverage.excludedPersonalCount > 0 && <p className="settings-footnote">{coverage.excludedPersonalCount === 1 ? "1 personal question duplicates a native question and is excluded from gameplay. It remains saved in your personal bank." : `${coverage.excludedPersonalCount} personal questions duplicate native questions and are excluded from gameplay. They remain saved in your personal bank.`}</p>}
      <details className="coverage-details"><summary>Coverage by ordinary bank and difficulty</summary><p>Each cell shows native + playable personal = combined. Gameplay requires at least {MINIMUM_QUESTIONS_PER_BUCKET} combined per difficulty. The native release target is {NATIVE_TARGET_QUESTIONS_PER_BUCKET} native per difficulty.</p>
        {categories.map((category) => <div className="coverage-group" key={category.id}><h3>{category.name}</h3><div className="coverage-table-wrap"><table className="coverage-table"><thead><tr><th scope="col">Bank</th>{questionDifficulties.map((difficulty) => <th scope="col" key={difficulty}>{difficulty[0].toUpperCase() + difficulty.slice(1)}</th>)}</tr></thead><tbody>{ordinary.filter((bank) => bank.parentId === category.id).map((bank) => <tr key={bank.id}><th scope="row">{bank.name}</th>{questionDifficulties.map((difficulty) => { const n = coverage.native.countsBySubcategory[bank.id][difficulty]; const p = coverage.playablePersonal.countsBySubcategory[bank.id][difficulty]; return <td key={difficulty}><span>{n} + {p} = <strong>{n + p}</strong></span><small>{n + p >= MINIMUM_QUESTIONS_PER_BUCKET ? "Ready" : "Below minimum"} · {n >= NATIVE_TARGET_QUESTIONS_PER_BUCKET ? "Target met" : "Below native target"}</small></td>; })}</tr>)}</tbody></table></div></div>)}
      </details>
      {snapshot.personalQuestions.length === 0 && <p className="settings-footnote">Your personal bank is empty.</p>}
    </>}
    <div className="data-actions"><Link className="primary-button" href="/expand">Generate Question Pack</Link><button className="secondary-button" type="button" disabled={!ready || reading || !snapshot.personalQuestions.length} onClick={() => void exportBank()}>Export Personal Bank</button><Link className="text-button" href="#personal-reset">Reset Personal Bank</Link></div>
    <p className="settings-footnote">Personal exports contain readable questions and answers.</p>
    <div className="data-form"><label htmlFor="pack-file">Import Question Pack</label><input id="pack-file" type="file" accept=".json,application/json" disabled={!bank || !ready || reading} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void inspect(file); }} /><small>Local JSON file, up to 16 MiB. Validation checks structure and duplicates, not factual accuracy.</small></div>
    {reading && <p role="status">Reviewing question pack…</p>}
    {review && <section className="data-review" aria-labelledby="import-review-title"><h3 id="import-review-title">Import review</h3><dl className="data-counts compact"><div><dt>Accepted</dt><dd>{review.result.summary.accepted}</dd></div><div><dt>Duplicates</dt><dd>{review.result.summary.duplicate}</dd></div><div><dt>Invalid</dt><dd>{review.result.summary.invalid}</dd></div><div><dt>Cross-category matches</dt><dd>{review.result.crossCategoryDuplicateCount}</dd></div></dl><p>{review.result.summary.accepted ? "Confirm to add the accepted records. Existing records remain intact." : "There are no new valid records to import."}</p><div className="data-actions"><button className="primary-button" disabled={!ready || reading || !review.result.summary.accepted} type="button" onClick={() => void confirmImport()}>Confirm Import</button><button className="secondary-button" disabled={!ready} type="button" onClick={() => setReview(null)}>Cancel Import</button></div></section>}
    {message && <p role={message.error ? "alert" : "status"} className={message.error ? "form-error" : "data-success"}>{message.text}</p>}
  </section>;
}
