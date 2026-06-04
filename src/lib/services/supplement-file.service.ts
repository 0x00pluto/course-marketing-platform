import { readFile } from "fs/promises";
import path from "path";

const TEXT_EXTENSIONS = new Set([".txt", ".md", ".csv", ".json"]);

export async function readSupplementFileText(
  storedPath: string | null | undefined,
): Promise<string | undefined> {
  if (!storedPath) return undefined;

  const filePath = path.join(process.cwd(), storedPath);
  const ext = path.extname(filePath).toLowerCase();

  if (TEXT_EXTENSIONS.has(ext)) {
    try {
      const text = await readFile(filePath, "utf-8");
      return text.trim() || undefined;
    } catch {
      return undefined;
    }
  }

  return `[已上传补充文件「${path.basename(filePath)}」，请结合附件人工核对关键信息]`;
}
