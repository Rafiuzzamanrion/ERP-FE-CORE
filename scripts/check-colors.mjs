// Fails when a colour is written anywhere but in src/app/globals.css.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ALLOWED = path.normalize("src/app/globals.css");

const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const property =
  "bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|shadow|accent|caret|divide|placeholder";

const rules = [
  [/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/gi, "hex colour"],
  [/\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/gi, "colour function"],
  [
    new RegExp(
      `\\b(?:${property})-(?:(?:${palette})-\\d+|black|white)\\b`,
      "g"
    ),
    "Tailwind palette class",
  ],
];

// Recharts sets these itself. shadcn selects them in order to replace them.
const ignored = /\[stroke='#\w+'\]/g;

export function findColors(source) {
  return source.split("\n").flatMap((line, index) =>
    rules.flatMap(([pattern, name]) =>
      [...line.replace(ignored, "").matchAll(pattern)].map((match) => ({
        line: index + 1,
        name,
        text: match[0],
      }))
    )
  );
}

function main() {
  const files = readdirSync("src", { recursive: true })
    .map((file) => path.join("src", file))
    .filter((file) => /\.(?:tsx?|css|mjs)$/.test(file) && file !== ALLOWED);
  const problems = files.flatMap((file) =>
    findColors(readFileSync(file, "utf8")).map(
      ({ line, name, text }) => `${file}:${line}  ${name}: ${text}`
    )
  );
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(`\n${problems.length} colours outside ${ALLOWED}.`);
    process.exit(1);
  }
  console.log(
    `check:colors: ${files.length} files, no colours outside ${ALLOWED}.`
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
