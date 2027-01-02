import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve, extname } from "node:path";
import ts from "typescript";
import { expect, type Page } from "@playwright/test";
import type { StorageSnapshot } from "@/lib/persistence/model";
import type * as Database from "@/lib/persistence/database";

// Compile the real persistence module for isolated browser-only tests. No test API ships with the app.
function browserBundle(entry: string, nativePacks?: readonly unknown[]): string {
  const modules: Record<string, { source: string; dependencies: Record<string, string> }> = {};
  function visit(path: string): string {
    const id = path.replaceAll("\\", "/");
    if (modules[id]) return id;
    const raw = readFileSync(path, "utf8");
    const source = extname(path) === ".json" ? `module.exports = ${raw};` : ts.transpileModule(raw, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    const item = { source, dependencies: {} as Record<string, string> };
    modules[id] = item;
    for (const match of source.matchAll(/require\(["']([^"']+)["']\)/g)) {
      const specifier = match[1];
      const base = specifier.startsWith("@/") ? resolve("src", specifier.slice(2)) : resolve(dirname(path), specifier);
      const target = [base, `${base}.ts`, `${base}/index.ts`].find((candidate) => existsSync(candidate) && [".ts", ".json"].includes(extname(candidate)));
      if (!target) throw new Error(`Cannot resolve test module ${specifier}`);
      item.dependencies[specifier] = visit(target);
    }
    return id;
  }
  const id = visit(resolve(entry));
  const nativeOverride = nativePacks ? `const bank = load(${JSON.stringify(resolve("src/lib/questions/native-bank.ts").replaceAll("\\", "/"))}); const originalLoader = bank.loadNativeQuestionBank; bank.loadNativeQuestionBank = () => originalLoader(${JSON.stringify(nativePacks)});` : "";
  return `(() => { const modules = ${JSON.stringify(modules)}; const cache = {}; function load(id) { if (cache[id]) return cache[id].exports; const module = { exports: {} }; cache[id] = module; const item = modules[id]; new Function('require','module','exports', item.source)(specifier => load(item.dependencies[specifier]), module, module.exports); return module.exports; } ${nativeOverride} window.__storageTest = load(${JSON.stringify(id)}); })()`;
}

let bundle: string | undefined;
export async function installStorageTestModule(page: Page, nativePacks?: readonly unknown[]) {
  bundle ??= browserBundle("src/lib/persistence/database.ts");
  await page.addScriptTag({ content: nativePacks ? browserBundle("src/lib/persistence/database.ts", nativePacks) : bundle });
}

declare global {
  interface Window { __storageTest: typeof Database; __restoreStorageTest?: () => void }
}

export async function savedData(page: Page): Promise<StorageSnapshot> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("mind-olympiad", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const tx = db.transaction(["profile", "sessions", "question-encounters", "personal-questions", "app-metadata"], "readonly");
      const all = (name: string) => new Promise<unknown[]>((resolve, reject) => { const request = tx.objectStore(name).getAll(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
      const [profiles, sessions, encounters, personalQuestions, metadata] = await Promise.all(["profile", "sessions", "question-encounters", "personal-questions", "app-metadata"].map(all));
      return { profile: profiles[0] ?? null, sessions, encounters, personalQuestions, metadata: metadata[0] ?? { id: "app", revision: 0, currentSessionId: null, lastSetup: null } } as StorageSnapshot;
    } finally { db.close(); }
  });
}

export async function holdReset(page: Page, name: "Reset Progress" | "Reset Bank" | "Reset All Data", input: "keyboard" | "pointer" = "keyboard") {
  const button = page.getByRole("button", { name, exact: true });
  await expect(button).toBeEnabled();
  if (input === "keyboard") {
    await button.focus();
    await expect(button).toBeFocused();
    await button.press("Space", { delay: 1600 });
    return;
  }
  await button.hover();
  await page.mouse.down();
  await page.waitForTimeout(1600);
  await page.mouse.up();
}

// Hold the next open success callback. The real transaction runs only after layout assertions.
export async function holdSave(page: Page) {
  return page.evaluateHandle(() => {
    const original = IDBFactory.prototype.open;
    let resume!: () => void;
    const gate = new Promise<void>((resolve) => { resume = resolve; });
    IDBFactory.prototype.open = function (...args) {
      IDBFactory.prototype.open = original;
      const request = original.apply(this, args);
      request.addEventListener("success", (event) => {
        event.stopImmediatePropagation();
        void gate.then(() => request.onsuccess?.(event));
      }, { once: true });
      return request;
    };
    return resume;
  });
}
