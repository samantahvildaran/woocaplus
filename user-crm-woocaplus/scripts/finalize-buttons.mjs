/**
 * Finalize Button rollout:
 * 1) Restore native widgets for date pickers + dropdown (dynamic data)
 * 2) Revert remaining dynamic-data Buttons (page numbers / option chips) to <button>
 * 3) Strip inline style={{ backgroundColor }} overrides from action Buttons
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = path.resolve("src");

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

    tags.push({
      start,
      end: j,
      selfClosing,
      attrs: source.slice(start + 7, selfClosing ? j - 2 : j - 1),
    });
    i = j;
  }
  return tags;
}

function isDynamicDataButton(attrs) {
  if (/\bkey=\{(day|y|m|page|pageNumber|option\.value|p|pkg\.id)\b/.test(attrs))
    return true;
  if (/\bkey=\{[^}]*page/i.test(attrs)) return true;
  if (
    /handleYearSelect|handleMonthSelect|handleDateSelect|goToPage\b|setCurrentPage\(page/.test(
      attrs,
    )
  )
    return true;
  if (/onChange\(option\.value\)/.test(attrs)) return true;
  if (
    /bg-brand text-white/.test(attrs) &&
    /(===|includes\()/.test(attrs) &&
    /key=\{/.test(attrs)
  )
    return true;
  // duration / cycle toggles with selected solid style
  if (
    /setDuration\(|setCycle\(|setNotificationType\(|setPromotionType\(|setTarget\(|handleRecipientToggle\(|handleMembershipToggle\(/.test(
      attrs,
    ) &&
    /bg-brand/.test(attrs)
  )
    return true;
  return false;
}

function stripButtonOnlyProps(attrs) {
  return attrs
    .replace(/\s*variant="[^"]*"/g, "")
    .replace(/\s*size="[^"]*"/g, "")
    .replace(/\s*hideIcon\b/g, "")
    .replace(/\s*fullWidth\b/g, "")
    .replace(/\s*loading=\{[^}]*\}/g, "")
    .replace(/\s*icon=\{[^}]*\}/g, "")
    .replace(/\s*customIcon=\{[^}]*\}/g, "")
    .replace(/\s*iconPosition="[^"]*"/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanActionButtonAttrs(attrs) {
  // remove inline backgroundColor styles that fight soft variants
  return attrs
    .replace(/\s*style=\{\{\s*backgroundColor:[^}]+\}\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const restoreFiles = [
  "src/components/ui/JalaliDateTimePicker.tsx",
  "src/components/ui/JalaliDatePicker.tsx",
  "src/components/ui/CustomDropdown.tsx",
];

for (const f of restoreFiles) {
  try {
    execSync(`git checkout HEAD -- "${f}"`, { stdio: "inherit" });
    console.log(`restored ${f}`);
  } catch {
    console.warn(`could not restore ${f}`);
  }
}

const restoredAbs = new Set(
  restoreFiles.map((f) => path.resolve(f).toLowerCase()),
);

let reverted = 0;
let cleaned = 0;

for (const file of walk(ROOT)) {
  if (restoredAbs.has(path.resolve(file).toLowerCase())) continue;

  let source = fs.readFileSync(file, "utf8");
  if (!source.includes("<Button")) continue;

  const tags = findButtonOpenTags(source);
  if (!tags.length) continue;

  for (let t = tags.length - 1; t >= 0; t--) {
    const tag = tags[t];
    const attrs = tag.attrs;

    if (isDynamicDataButton(attrs)) {
      const cleanedAttrs = stripButtonOnlyProps(attrs);
      const open = tag.selfClosing
        ? `<button ${cleanedAttrs} />`
        : `<button ${cleanedAttrs}>`;
      source = source.slice(0, tag.start) + open + source.slice(tag.end);
      reverted += 1;
      continue;
    }

    const nextAttrs = cleanActionButtonAttrs(attrs);
    if (nextAttrs !== attrs.trim()) {
      const open = tag.selfClosing
        ? `<Button ${nextAttrs} />`
        : `<Button ${nextAttrs}>`;
      source = source.slice(0, tag.start) + open + source.slice(tag.end);
      cleaned += 1;
    }
  }

  fs.writeFileSync(file, source);
}

// Fix closing tags: </Button> that belong to reverted <button>
for (const file of walk(ROOT)) {
  if (restoredAbs.has(path.resolve(file).toLowerCase())) continue;
  let source = fs.readFileSync(file, "utf8");
  if (!source.includes("<button") || !source.includes("</Button>")) continue;

  const re = /<\/?Button\b[^>]*\/?>|<\/?button\b[^>]*\/?>/g;
  const tokens = [];
  let m;
  while ((m = re.exec(source)) !== null) {
    tokens.push({ index: m.index, text: m[0], end: m.index + m[0].length });
  }
  const opens = [];
  const replacements = [];
  for (const tok of tokens) {
    const isClose = tok.text.startsWith("</");
    const isSelf = /\/>$/.test(tok.text);
    if (isSelf) continue;
    const isButtonComp = /<\/?Button\b/.test(tok.text);
    const isNative = /<\/?button\b/.test(tok.text);
    if (!isClose) {
      opens.push({ isNative, isButtonComp });
      continue;
    }
    const open = opens.pop();
    if (!open) continue;
    if (open.isNative && isButtonComp && tok.text === "</Button>") {
      replacements.push(tok);
    }
  }
  for (let i = replacements.length - 1; i >= 0; i--) {
    const tok = replacements[i];
    source = source.slice(0, tok.index) + "</button>" + source.slice(tok.end);
  }
  fs.writeFileSync(file, source);
}

console.log(`Reverted dynamic Buttons: ${reverted}`);
console.log(`Cleaned action Button attrs: ${cleaned}`);
