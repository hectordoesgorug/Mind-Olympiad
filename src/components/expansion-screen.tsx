"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "./app-shell";
import { ResumeCard } from "./resume-card";
import { getCategoryById, getOrderedMainCategories, getOrdinaryQuestionBanks, isOrdinaryQuestionBankId } from "@/lib/catalog";
import { questionDifficulties, type QuestionDifficulty } from "@/lib/questions";
import { generationPrompt, maximumGenerationQuantity } from "@/lib/questions/expansion";

const ordinary = getOrdinaryQuestionBanks();
const categories = getOrderedMainCategories().filter((main) => ordinary.some((bank) => bank.parentId === main.id));

export function ExpansionScreen() {
  const params = useSearchParams();
  const recommended = [...new Set(params.getAll("bank").filter(isOrdinaryQuestionBankId))];
  return <ExpansionForm key={recommended.join(",")} recommended={recommended} />;
}

function ExpansionForm({ recommended }: { readonly recommended: readonly string[] }) {
  const [bankId, setBankId] = useState(recommended[0] ?? ordinary[0].id);
  const bank = getCategoryById(bankId)!;
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("easy");
  const [quantity, setQuantity] = useState("12");
  const [prompt, setPrompt] = useState("");
  const [message, setMessage] = useState("");
  const validQuantity = Number.isInteger(Number(quantity)) && Number(quantity) >= 1 && Number(quantity) <= maximumGenerationQuantity;

  function changeBank(id: string) { setBankId(id); setPrompt(""); setMessage(""); }
  function generate() {
    if (!validQuantity) return;
    setPrompt(generationPrompt(bankId, difficulty, Number(quantity)));
    setMessage("");
  }
  async function copy() {
    try { await navigator.clipboard.writeText(prompt); setMessage("Prompt copied."); }
    catch { setMessage("Clipboard access is unavailable. Select and copy the prompt manually."); }
  }

  return <AppShell title="Question bank expansion" backHref="/settings" backLabel="Settings" width="settings">
    <section className="page-intro"><p className="eyebrow">Expand your challenge</p><h1>Generate Question Pack</h1><p>Prepare a prompt for an external AI assistant, then import its downloadable JSON file.</p></section>
    <section className="settings-panel data-panel" aria-labelledby="generation-title">
      <h2 id="generation-title">Choose your questions</h2>
      {recommended.length > 0 && <div className="recommended-banks"><p>Recommended from repeated encounters</p><div className="data-actions">{recommended.map((id) => <button key={id} type="button" className="secondary-button" aria-pressed={bankId === id} onClick={() => changeBank(id)}>{getCategoryById(id)!.name}</button>)}</div></div>}
      <form className="data-form" onSubmit={(event) => { event.preventDefault(); generate(); }}>
        <label htmlFor="generation-category">Main category</label><select id="generation-category" value={bank.parentId!} onChange={(event) => changeBank(ordinary.find((item) => item.parentId === event.target.value)!.id)}>{categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
        <label htmlFor="generation-bank">Question bank</label><select id="generation-bank" value={bankId} onChange={(event) => changeBank(event.target.value)}>{ordinary.filter((item) => item.parentId === bank.parentId).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>
        <label htmlFor="generation-difficulty">Difficulty</label><select id="generation-difficulty" value={difficulty} onChange={(event) => { setDifficulty(event.target.value as QuestionDifficulty); setPrompt(""); setMessage(""); }}>{questionDifficulties.map((item) => <option value={item} key={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}</select>
        <label htmlFor="generation-quantity">Question quantity</label><input id="generation-quantity" type="number" min={1} max={maximumGenerationQuantity} step={1} required value={quantity} onChange={(event) => { setQuantity(event.target.value); setPrompt(""); setMessage(""); }} />
        <small>Suggested quantity is 12. Request 1–{maximumGenerationQuantity} per pack.</small>
        <button type="submit" className="primary-button" disabled={!validQuantity}>Generate Prompt</button>
      </form>
    </section>
    {prompt && <section className="settings-panel data-panel" aria-labelledby="prompt-title"><h2 id="prompt-title">Generated prompt</h2><label className="sr-only" htmlFor="generation-prompt">Generated prompt</label><textarea id="generation-prompt" readOnly value={prompt} rows={13} /><button type="button" className="primary-button" onClick={() => void copy()}>Copy Prompt</button>{message && <p role="status">{message}</p>}</section>}
    <section className="settings-panel data-panel"><h2>Get your JSON file</h2><ol className="data-instructions"><li>Copy the prompt and paste it into an external AI assistant of your choice.</li><li>Download the generated JSON file. The assistant may disregard the file-only instruction and display answers; this workflow reduces accidental spoilers.</li><li>Return to Settings and import the file. Structural validation cannot establish factual accuracy.</li></ol><Link className="secondary-button" href="/settings#question-bank">Import Question Pack</Link><p className="settings-footnote">There is no direct AI connection. The prompt includes only the selected category, difficulty, quantity and question contract.</p></section>
    <ResumeCard />
  </AppShell>;
}
