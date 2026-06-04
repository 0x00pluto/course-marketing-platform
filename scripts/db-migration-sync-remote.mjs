#!/usr/bin/env node
/**
 * 仅补齐「远端有、本地无」的迁移文件，不覆盖已有 .sql。
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "supabase", "migrations");
const backupDir = path.join(repoRoot, ".migration-sync-backup");

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: opts.inheritStdio ? "inherit" : ["inherit", "pipe", "pipe"],
  });
  if (r.status !== 0) {
    if (!opts.inheritStdio) {
      process.stderr.write(r.stderr || "");
    }
    process.exit(r.status ?? 1);
  }
  return r.stdout || "";
}

function listMigrationFiles() {
  if (!fs.existsSync(migrationsDir)) return [];
  return fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
}

console.log("检查 linked 项目迁移对齐情况…");
try {
  run("supabase", ["migration", "list"]);
} catch {
  console.log("Supabase CLI 未 link 或未安装，跳过 sync-remote。");
  process.exit(0);
}
