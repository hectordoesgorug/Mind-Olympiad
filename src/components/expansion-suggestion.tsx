import Link from "next/link";
import { getCategoryById } from "@/lib/catalog";
import { expansionHref } from "@/lib/questions/expansion";

export function ExpansionSuggestion({ bankIds, result = false, ready, dismiss }: { readonly bankIds: readonly string[]; readonly result?: boolean; readonly ready: boolean; readonly dismiss: () => void }) {
  const names = bankIds.map((id) => getCategoryById(id)?.name ?? id).join(", ");
  return <section className={`expansion-suggestion${result ? " result-suggestion" : ""}`} aria-label="Question bank expansion suggestion">
    <div><p className="eyebrow">More variety</p><h2>This bank may benefit from more variety</h2><p>You have encountered 5 or more questions from {names || "this question bank"} in earlier games. Generate a prompt to expand your personal bank.</p><Link className="secondary-button" href={expansionHref(bankIds)}>Expand Question Bank</Link></div>
    <button className="text-button" type="button" disabled={!ready} onClick={dismiss}>Dismiss</button>
  </section>;
}
