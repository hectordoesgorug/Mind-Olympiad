export const packFileLimit = 16 * 1024 * 1024;
export const backupFileLimit = 128 * 1024 * 1024;

export async function readJsonFile(file: File, limit: number): Promise<unknown> {
  if (file.size > limit) throw new Error(`File exceeds the ${limit / 1024 / 1024} MiB limit.`);
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()); } catch { throw new Error("The local file must be readable UTF-8 text."); }
  try { return JSON.parse(text) as unknown; } catch { throw new Error("File must contain valid JSON."); }
}

export function downloadJson(data: unknown, filename: string, limit: number) {
  const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
  if (blob.size > limit) throw new Error(`Export exceeds the ${limit / 1024 / 1024} MiB compatible file limit. No file was downloaded.`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
