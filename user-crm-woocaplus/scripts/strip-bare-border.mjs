/**
 * Remove leftover bare `border` tokens from <Button ... className="..."> only.
 */
import fs from "node:fs";
import path from "node:path";

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out);
    else if (e.name.endsWith(".tsx") && e.name !== "Button.tsx") out.push(f);
  }
  return out;
}

function findButtonOpenTags(source) {
  const tags = [];
  let i = 0;
  while (i < source.length) {
    const start = source.indexOf("<Button", i);
    if (start === -1) break;
    const after = source[start + 7];
    if (after && /[A-Za-z0-9]/.test(after)) {
      i = start + 7;
      continue;
    }

    let j = start + 7;
    let depthBrace = 0;
    let depthParen = 0;
    let depthBracket = 0;
    let quote = null;
    let selfClosing = false;

    while (j < source.length) {
      const ch = source[j];
      if (quote) {
        if (ch === "\\" && quote !== "`") {
          j += 2;
          continue;
        }
        if (ch === quote) quote = null;
        j++;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
        j++;
        continue;
      }
      if (ch === "{") {
        depthBrace++;
        j++;
        continue;
      }
      if (ch === "}") {
        depthBrace = Math.max(0, depthBrace - 1);
        j++;
        continue;
      }
      if (ch === "(") {
        depthParen++;
        j++;
        continue;
      }
      if (ch === ")") {
        depthParen = Math.max(0, depthParen - 1);
        j++;
        continue;
      }
      if (ch === "[") {
        depthBracket++;
        j++;
        continue;
      }
      if (ch === "]") {
        depthBracket = Math.max(0, depthBracket - 1);
        j++;
        continue;
      }
      if (depthBrace === 0 && depthParen === 0 && depthBracket === 0) {
        if (ch === "/" && source[j + 1] === ">") {
          selfClosing = true;
          j += 2;
          break;
        }
        if (ch === ">") {
          j++;
          break;
        }
      }
      j++;
    }

    tags.push({ start, end: j, selfClosing });
    i = j;
  }
  return tags;
}

function stripBareBorder(attrs) {
  return attrs.replace(
    /className=("([^"]*)"|`([^`]*)`)/g,
    (full, _q, dbl, tpl) => {
      const value = dbl ?? tpl ?? "";
      if (!/(^|\s)border(\s|$)/.test(value)) return full;
      const next = value
        .split(/\s+/)
        .filter((t) => t && t !== "border")
        .join(" ");
      if (next === value) return full;
      if (dbl != null) return `className="${next}"`;
      return `className={\`${next}\`}`;
    },
  );
}

let filesChanged = 0;
let tagsChanged = 0;

for (const file of walk("src")) {
  let source = fs.readFileSync(file, "utf8");
  if (!source.includes("<Button")) continue;
  const tags = findButtonOpenTags(source);
  if (!tags.length) continue;

  let changed = false;
  for (let t = tags.length - 1; t >= 0; t--) {
    const tag = tags[t];
    const chunk = source.slice(tag.start, tag.end);
    const next = stripBareBorder(chunk);
    if (next !== chunk) {
      source = source.slice(0, tag.start) + next + source.slice(tag.end);
      tagsChanged += 1;
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(file, source);
    filesChanged += 1;
  }
}

console.log(`Cleaned bare border on ${tagsChanged} Button tags in ${filesChanged} files`);
