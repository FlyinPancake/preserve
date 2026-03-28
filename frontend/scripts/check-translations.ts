/**
 * Checks that all locale files have the same keys as the base locale (en).
 * Exits with code 1 if any translations are missing.
 *
 * Usage: bun scripts/check-translations.ts
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const messagesDir = join(import.meta.dirname, "../messages");
const baseLocale = "en";

const files = await readdir(messagesDir);
const jsonFiles = files.filter((f) => f.endsWith(".json"));

const baseFile = join(messagesDir, `${baseLocale}.json`);
const baseKeys = Object.keys(JSON.parse(await readFile(baseFile, "utf-8")));

let hasErrors = false;

for (const file of jsonFiles) {
  const locale = file.replace(".json", "");
  if (locale === baseLocale) continue;

  const filePath = join(messagesDir, file);
  const keys = Object.keys(JSON.parse(await readFile(filePath, "utf-8")));

  const missing = baseKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !baseKeys.includes(k));

  if (missing.length > 0) {
    console.error(`❌ ${locale}: missing ${missing.length} key(s): ${missing.join(", ")}`);
    hasErrors = true;
  }

  if (extra.length > 0) {
    console.warn(`⚠️  ${locale}: ${extra.length} extra key(s): ${extra.join(", ")}`);
  }

  if (missing.length === 0 && extra.length === 0) {
    console.log(`✅ ${locale}: all ${baseKeys.length} keys present`);
  }
}

process.exit(hasErrors ? 1 : 0);
