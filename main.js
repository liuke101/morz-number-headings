// Number Headings — native Morz SDK plugin (no imports/requires; CommonJS).
// Pure domain logic first, then a thin activate() shell using only ctx.* APIs.

const DEFAULT_SETTINGS = Object.freeze({
  skipTopLevel: false,
  firstLevel: 1,
  maxLevel: 6,
  styleLevel1: "1",
  styleLevelOther: "1",
  auto: false,
  separatorLevel1: "",
  separatorLevelOther: "",
  contents: "",
  skipHeadings: "",
  startAt: "",
  off: false,
});

const SEPARATORS = Object.freeze([
  "",
  ":",
  " :",
  ".",
  " .",
  "-",
  " -",
  "—",
  " —",
  ")",
  " )",
  "、",
]);

// ---------------------------------------------------------------------------
// Settings validation and normalization
// ---------------------------------------------------------------------------

function isValidNumberingStyleString(s) {
  return s === "1" || s === "A" || s === "I" || s === "一";
}

function isValidArabicNumberingValueString(s) {
  return /^[0-9]+$/.test(s);
}

function isValidAlphabetNumberingValueString(s) {
  return /^[A-Z]$/.test(s);
}

function isValidRomanNumberingValueString(s) {
  return /^[0IVXLCDM]+$/.test(s);
}

function isValidChineseNumberingValueString(s) {
  if (typeof s !== "string" || s.length === 0) return false;
  const value = parseChineseNumeral(s);
  return Number.isInteger(value) && value > 0 && chineseNumeral(value) === s;
}

function isValidNumberingValueString(s) {
  return (
    s === "" ||
    isValidArabicNumberingValueString(s) ||
    isValidAlphabetNumberingValueString(s) ||
    isValidRomanNumberingValueString(s) ||
    isValidChineseNumberingValueString(s)
  );
}

function isValidFlag(f) {
  return f === true || f === false;
}

// Original front-matter validator (kept for parity).
function isValidFirstOrMaxLevel(x) {
  return typeof x === "number" && x >= 1 && x <= 6;
}

function isIntegerLevel(x) {
  return typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 6;
}

function isValidSeparator(x) {
  return typeof x === "string" && SEPARATORS.indexOf(x) !== -1;
}

function isValidBlockIdSetting(x) {
  return typeof x === "string" && (x === "" || x.startsWith("^"));
}

function isNonEmptyBlockId(x) {
  return typeof x === "string" && x.length > 2 && x.startsWith("^");
}

function normalizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const bool = (key) =>
    typeof src[key] === "boolean" ? src[key] : DEFAULT_SETTINGS[key];
  const level = (key) =>
    isIntegerLevel(src[key]) ? src[key] : DEFAULT_SETTINGS[key];
  const style = (key) =>
    isValidNumberingStyleString(src[key]) ? src[key] : DEFAULT_SETTINGS[key];
  const blockId = (key) =>
    isValidBlockIdSetting(src[key]) ? src[key] : DEFAULT_SETTINGS[key];
  const separator = (key) => {
    if (isValidSeparator(src[key])) return src[key];
    if (isValidSeparator(src.separator)) return src.separator;
    return DEFAULT_SETTINGS[key];
  };
  return {
    skipTopLevel: bool("skipTopLevel"),
    firstLevel: level("firstLevel"),
    maxLevel: level("maxLevel"),
    styleLevel1: style("styleLevel1"),
    styleLevelOther: style("styleLevelOther"),
    auto: bool("auto"),
    separatorLevel1: separator("separatorLevel1"),
    separatorLevelOther: separator("separatorLevelOther"),
    contents: blockId("contents"),
    skipHeadings: blockId("skipHeadings"),
    startAt:
      typeof src.startAt === "string" ? src.startAt : DEFAULT_SETTINGS.startAt,
    off: bool("off"),
  };
}

function settingsEqual(a, b) {
  const left = normalizeSettings(a);
  const right = normalizeSettings(b);
  const keys = Object.keys(DEFAULT_SETTINGS);
  for (let i = 0; i < keys.length; i++) {
    if (left[keys[i]] !== right[keys[i]]) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Roman numerals (local implementation, no npm dependency)
// ---------------------------------------------------------------------------

const ROMAN_VALUES = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};

const ROMAN_PAIRS = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

function romanize(num) {
  let n = Math.trunc(Number(num));
  if (!Number.isFinite(n) || n <= 0) return "";
  let out = "";
  for (let i = 0; i < ROMAN_PAIRS.length; i++) {
    const value = ROMAN_PAIRS[i][0];
    const numeral = ROMAN_PAIRS[i][1];
    while (n >= value) {
      out += numeral;
      n -= value;
    }
  }
  return out;
}

function deromanize(str) {
  const s = String(str).toUpperCase();
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = ROMAN_VALUES[s[i]] || 0;
    const next = ROMAN_VALUES[s[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

// ---------------------------------------------------------------------------
// Chinese numerals (local implementation, no npm dependency)
// ---------------------------------------------------------------------------

const CHINESE_DIGITS = "零一二三四五六七八九";
const CHINESE_DIGIT_VALUES = Object.freeze({
  零: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
});
const CHINESE_UNIT_VALUES = Object.freeze({
  十: 10,
  百: 100,
  千: 1000,
});

function chineseNumeral(num) {
  let n = Math.trunc(Number(num));
  if (!Number.isFinite(n) || n < 0) return "";
  if (n === 0) return "零";
  if (n >= 10000) {
    const high = Math.floor(n / 10000);
    const low = n % 10000;
    const highText = chineseNumeral(high);
    if (low === 0) return highText + "万";
    const pad = low < 1000 ? "零" : "";
    return highText + "万" + pad + chineseNumeral(low);
  }
  const digits = String(n).split("").map(Number);
  const units = ["", "十", "百", "千"];
  let out = "";
  let zeroPending = false;
  for (let i = 0; i < digits.length; i++) {
    const digit = digits[i];
    const unit = units[digits.length - 1 - i];
    if (digit === 0) {
      if (out.length > 0) zeroPending = true;
      continue;
    }
    if (zeroPending) {
      out += "零";
      zeroPending = false;
    }
    out += CHINESE_DIGITS[digit] + unit;
  }
  return out.startsWith("一十") ? out.slice(1) : out;
}

function parseChineseNumeral(str) {
  const s = String(str);
  if (!/^[零一二三四五六七八九十百千万]+$/.test(s)) return NaN;
  let total = 0;
  let section = 0;
  let number = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "万") {
      section = (section + number) * 10000;
      total += section;
      section = 0;
      number = 0;
    } else if (CHINESE_UNIT_VALUES[ch]) {
      const unit = CHINESE_UNIT_VALUES[ch];
      if (number === 0) number = 1;
      section += number * unit;
      number = 0;
    } else {
      number = CHINESE_DIGIT_VALUES[ch];
    }
  }
  return total + section + number;
}

// ---------------------------------------------------------------------------
// Numbering tokens (ported from numberingTokens.ts)
// ---------------------------------------------------------------------------

function zerothNumberingTokenInStyle(style) {
  switch (style) {
    case "1":
      return { style: "1", value: 0 };
    case "A":
      return { style: "A", value: "Z" };
    case "I":
      return { style: "I", value: "0" };
    case "一":
      return { style: "一", value: 0 };
    default:
      return { style: "1", value: 0 };
  }
}

function firstNumberingTokenInStyle(style) {
  switch (style) {
    case "1":
      return { style: "1", value: 1 };
    case "A":
      return { style: "A", value: "A" };
    case "I":
      return { style: "I", value: "I" };
    case "一":
      return { style: "一", value: 1 };
    default:
      return { style: "1", value: 1 };
  }
}

function nextNumberingToken(t) {
  switch (t.style) {
    case "1":
      return { style: "1", value: t.value + 1 };
    case "A":
      if (t.value === "Z") return { style: "A", value: "A" };
      return {
        style: "A",
        value: String.fromCharCode(t.value.charCodeAt(0) + 1),
      };
    case "I":
      if (t.value === "0") return { style: "I", value: "I" };
      return { style: "I", value: romanize(deromanize(t.value) + 1) };
    case "一":
      return { style: "一", value: t.value + 1 };
    default:
      return { style: "1", value: 0 };
  }
}

function previousNumberingToken(t) {
  switch (t.style) {
    case "1":
      return { style: "1", value: t.value - 1 };
    case "A":
      if (t.value === "A") return { style: "A", value: "Z" };
      return {
        style: "A",
        value: String.fromCharCode(t.value.charCodeAt(0) - 1),
      };
    case "I":
      if (t.value === "I") return { style: "I", value: "0" };
      return { style: "I", value: romanize(deromanize(t.value) - 1) };
    case "一":
      return { style: "一", value: t.value - 1 };
    default:
      return { style: "1", value: 0 };
  }
}

function printableNumberingToken(t) {
  switch (t.style) {
    case "1":
      return String(t.value);
    case "A":
      return t.value;
    case "I":
      return t.value;
    case "一":
      return chineseNumeral(t.value);
    default:
      return "";
  }
}

function numberingTokenOrdinal(t) {
  switch (t.style) {
    case "1":
      return t.value;
    case "A":
      return t.value === "" ? 0 : t.value.charCodeAt(0) - 64;
    case "I":
      return deromanize(t.value);
    case "一":
      return t.value;
    default:
      return 0;
  }
}

function printableNumberInStyle(n, style) {
  switch (style) {
    case "1":
      return String(n);
    case "A": {
      const index = (((Math.trunc(n) - 1) % 26) + 26) % 26;
      return String.fromCharCode(65 + index);
    }
    case "I":
      return n > 0 ? romanize(n) : "0";
    case "一":
      return chineseNumeral(n);
    default:
      return String(n);
  }
}

const SEPARATOR_OPTION_DEFS = Object.freeze([
  ["", "settings.separator.none", "None ({n} Title)", "无分隔符（{n} 标题）"],
  [":", "settings.separator.colon", "Colon ({n}: Title)", "冒号（{n}: 标题）"],
  [" :", "settings.separator.spaceColon", "Space + colon ({n} : Title)", "空格 + 冒号（{n} : 标题）"],
  [".", "settings.separator.dot", "Dot ({n}. Title)", "点（{n}. 标题）"],
  [" .", "settings.separator.spaceDot", "Space + dot ({n} . Title)", "空格 + 点（{n} . 标题）"],
  ["-", "settings.separator.dash", "Dash ({n}- Title)", "短横线（{n}- 标题）"],
  [" -", "settings.separator.spaceDash", "Space + dash ({n} - Title)", "空格 + 短横线（{n} - 标题）"],
  ["—", "settings.separator.emdash", "Em dash ({n}— Title)", "破折号（{n}— 标题）"],
  [" —", "settings.separator.spaceEmdash", "Space + em dash ({n} — Title)", "空格 + 破折号（{n} — 标题）"],
  ["、", "settings.separator.dunhao", "Ideographic comma ({n}、 Title)", "顿号（{n}、 标题）"],
  [")", "settings.separator.paren", "Right parenthesis ({n}) Title)", "右括号（{n}) 标题）"],
  [" )", "settings.separator.spaceParen", "Space + right parenthesis ({n} ) Title)", "空格 + 右括号（{n} ) 标题）"],
]);

function separatorExampleLevel1(style) {
  return printableNumberInStyle(1, style);
}

function separatorExampleOther(style) {
  const token = printableNumberInStyle(1, style);
  return token + "." + token;
}

function buildSeparatorOptions(t, example) {
  return SEPARATOR_OPTION_DEFS.map((def) => [
    def[0],
    t(def[1], def[2], def[3]).replace("{n}", example),
  ]);
}

function makeNumberingString(numberingStack, style) {
  let numberingString = "";
  for (let i = 0; i < numberingStack.length; i++) {
    numberingString += i === 0 ? " " : ".";
    numberingString += style
      ? printableNumberInStyle(numberingTokenOrdinal(numberingStack[i]), style)
      : printableNumberingToken(numberingStack[i]);
  }
  return numberingString;
}

function startAtOrZerothInStyle(startAtSettingString, style) {
  if (startAtSettingString === "") return zerothNumberingTokenInStyle(style);

  let firstNumberingTokenFromSetting;
  switch (style) {
    case "1":
      if (!isValidArabicNumberingValueString(startAtSettingString)) {
        return zerothNumberingTokenInStyle(style);
      }
      firstNumberingTokenFromSetting = {
        style: "1",
        value: parseInt(startAtSettingString, 10),
      };
      break;
    case "A":
      if (!isValidAlphabetNumberingValueString(startAtSettingString)) {
        return zerothNumberingTokenInStyle(style);
      }
      firstNumberingTokenFromSetting = {
        style: "A",
        value: startAtSettingString,
      };
      break;
    case "I":
      if (!isValidRomanNumberingValueString(startAtSettingString)) {
        return zerothNumberingTokenInStyle(style);
      }
      firstNumberingTokenFromSetting = {
        style: "I",
        value: startAtSettingString,
      };
      break;
    case "一":
      if (!isValidChineseNumberingValueString(startAtSettingString)) {
        return zerothNumberingTokenInStyle(style);
      }
      firstNumberingTokenFromSetting = {
        style: "一",
        value: parseChineseNumeral(startAtSettingString),
      };
      break;
    default:
      return zerothNumberingTokenInStyle("1");
  }

  return previousNumberingToken(firstNumberingTokenFromSetting);
}

// ---------------------------------------------------------------------------
// Text processing (ported from textProcessing.ts)
// ---------------------------------------------------------------------------

function createSupportFlagsFromSettings(styleLevel1, styleLevelOther) {
  return {
    alphabet: styleLevel1 === "A" || styleLevelOther === "A",
    roman: styleLevel1 === "I" || styleLevelOther === "I",
    chinese: styleLevel1 === "一" || styleLevelOther === "一",
  };
}

function getRegexForHeaderString(flags) {
  const tokens = ["[0-9]+"];
  if (flags && flags.alphabet) tokens.push("[A-Z]");
  if (flags && flags.roman) tokens.push("[IVXLCDM]+");
  if (flags && flags.chinese) tokens.push("[一二三四五六七八九十百千万零]+");
  const token = "(?:" + tokens.join("|") + ")";
  return new RegExp(
    "^\\s{0,4}#+( )?(" +
      token +
      "\\.)*" +
      token +
      "?( )?[)—:.、-]?( )+",
    "g"
  );
}

function findRangeInHeaderString(lineText, lineNumber, flags) {
  const regex = getRegexForHeaderString(flags);
  if (!lineText) return undefined;

  const matches = lineText.match(regex);
  if (matches && matches.length !== 1) {
    console.warn("Unexpected heading format: '" + lineText + "'");
    return undefined;
  }

  const match = matches ? matches[0] : "";
  return {
    from: { line: lineNumber, ch: 0 },
    to: { line: lineNumber, ch: match.length },
  };
}

function updateSettingsFromFrontMatterFormatPart(part, settings) {
  let partWithoutSeparator = part;
  const potentialTwoCharSeparator = part.slice(-2);
  if (isValidSeparator(potentialTwoCharSeparator)) {
    settings.separatorLevel1 = potentialTwoCharSeparator;
    settings.separatorLevelOther = potentialTwoCharSeparator;
    partWithoutSeparator = part.slice(0, -2);
  } else {
    const potentialOneCharSeparator = part.slice(-1);
    if (isValidSeparator(potentialOneCharSeparator)) {
      settings.separatorLevel1 = potentialOneCharSeparator;
      settings.separatorLevelOther = potentialOneCharSeparator;
      partWithoutSeparator = part.slice(0, -1);
    } else {
      settings.separatorLevel1 = "";
      settings.separatorLevelOther = "";
    }
  }

  const descriptors = partWithoutSeparator.split(".");
  let firstNumberedDescriptor = 0;

  if (descriptors.length > 1 && descriptors[0] === "_") {
    settings.skipTopLevel = true;
    firstNumberedDescriptor = 1;
  } else {
    settings.skipTopLevel = false;
  }

  if (descriptors.length - firstNumberedDescriptor >= 2) {
    const styleLevel1 = descriptors[firstNumberedDescriptor];
    if (isValidNumberingStyleString(styleLevel1)) {
      settings.styleLevel1 = styleLevel1;
    }
    const styleLevelOther = descriptors[firstNumberedDescriptor + 1];
    if (isValidNumberingStyleString(styleLevelOther)) {
      settings.styleLevelOther = styleLevelOther;
    }
  }

  return settings;
}

// ---------------------------------------------------------------------------
// Line indexing shared by front matter parsing/writing and document planning
// ---------------------------------------------------------------------------

function scanTextLines(text, startOffset) {
  const lines = [];
  let i = startOffset;
  while (i < text.length) {
    const nl = text.indexOf("\n", i);
    if (nl === -1) {
      lines.push({ start: i, text: text.slice(i), eol: "" });
      break;
    }
    let end = nl;
    let eol = "\n";
    if (end > i && text.charCodeAt(end - 1) === 13) {
      end -= 1;
      eol = "\r\n";
    }
    lines.push({ start: i, text: text.slice(i, end), eol });
    i = nl + 1;
  }
  return lines;
}

function indexText(text) {
  const src = typeof text === "string" ? text : "";
  const lines = [];
  let start = 0;
  const len = src.length;
  for (;;) {
    const nl = src.indexOf("\n", start);
    if (nl === -1) {
      lines.push({ start, end: len, text: src.slice(start) });
      break;
    }
    lines.push({ start, end: nl, text: src.slice(start, nl) });
    start = nl + 1;
    if (start > len) break;
  }
  return { text: src, lines };
}

// ---------------------------------------------------------------------------
// Front matter parsing (top-level scalar keys)
// ---------------------------------------------------------------------------

function parseYamlScalar(raw) {
  let value = String(raw == null ? "" : raw).trim();
  if (value === "") return null;

  const first = value[0];
  if (first === "'" || first === '"') {
    let out = "";
    let i = 1;
    let closed = false;
    while (i < value.length) {
      const ch = value[i];
      if (first === "'" && ch === "'") {
        if (value[i + 1] === "'") {
          out += "'";
          i += 2;
          continue;
        }
        closed = true;
        i++;
        break;
      }
      if (first === '"' && ch === '"') {
        closed = true;
        i++;
        break;
      }
      if (first === '"' && ch === "\\" && i + 1 < value.length) {
        const esc = value[i + 1];
        const escapes = {
          n: "\n",
          r: "\r",
          t: "\t",
          b: "\b",
          f: "\f",
          '"': '"',
          "\\": "\\",
          "/": "/",
        };
        out += Object.prototype.hasOwnProperty.call(escapes, esc)
          ? escapes[esc]
          : esc;
        i += 2;
        continue;
      }
      out += ch;
      i++;
    }
    if (closed) return out;
    return value;
  }

  const commentIdx = value.search(/\s#/);
  if (commentIdx !== -1) value = value.slice(0, commentIdx).trim();
  if (value === "") return null;
  if (/^(?:true|false)$/i.test(value)) return value.toLowerCase() === "true";
  if (/^(?:null|~)$/i.test(value)) return null;
  if (/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(value)) return Number(value);
  return value;
}

function unquoteYamlKey(rawKey) {
  let key = rawKey.trim();
  if (key.length >= 2 && key[0] === key[key.length - 1]) {
    if (key[0] === "'") return key.slice(1, -1).replace(/''/g, "'");
    if (key[0] === '"') {
      try {
        return JSON.parse(key);
      } catch (error) {
        return key.slice(1, -1);
      }
    }
  }
  return key;
}

function parseFrontMatter(text) {
  if (typeof text !== "string") return null;
  let startOffset = 0;
  if (text.charCodeAt(0) === 0xfeff) startOffset = 1;
  const lines = scanTextLines(text, startOffset);
  if (lines.length === 0 || lines[0].text.trim() !== "---") return null;

  let closeIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    const trimmed = lines[i].text.trim();
    if (trimmed === "---" || trimmed === "...") {
      closeIdx = i;
      break;
    }
  }
  if (closeIdx === -1) return null;

  const data = Object.create(null);
  for (let i = 1; i < closeIdx; i++) {
    const line = lines[i].text;
    if (!line || line.trim() === "") continue;
    if (/^\s/.test(line)) continue;
    if (line.trimStart().startsWith("#")) continue;
    if (line.startsWith("-") || line.startsWith("?")) continue;

    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const rawKey = line.slice(0, colon).trim();
    if (!rawKey) continue;
    const key = unquoteYamlKey(rawKey);
    data[key] = parseYamlScalar(line.slice(colon + 1));
  }
  return data;
}

// ---------------------------------------------------------------------------
// Front matter settings parsing / serialization (ported from frontMatter.ts)
// ---------------------------------------------------------------------------

function parseCompactFrontMatterSettings(fm) {
  if (!fm) return undefined;
  const entry = fm["number headings"];
  if (!entry) return undefined;

  const entryString = String(entry);
  const parts = entryString.split(",");
  let settings = { ...DEFAULT_SETTINGS };
  let explicitSeparatorLevel1;
  let explicitSeparatorLevelOther;

  for (let i = 0; i < parts.length; i++) {
    const trimmedPart = parts[i].trim();
    if (trimmedPart.length === 0) continue;

    if (trimmedPart === "off") {
      settings.off = true;
    } else if (trimmedPart === "auto") {
      settings.auto = true;
    } else if (trimmedPart.startsWith("first-level")) {
      const nstring = trimmedPart.substring("first-level".length + 1);
      const n = parseInt(nstring, 10);
      if (isValidFirstOrMaxLevel(n)) settings.firstLevel = n;
    } else if (trimmedPart.startsWith("max")) {
      const nstring = trimmedPart.substring("max".length + 1);
      const n = parseInt(nstring, 10);
      if (isValidFirstOrMaxLevel(n)) settings.maxLevel = n;
    } else if (trimmedPart.startsWith("start-at")) {
      const value = trimmedPart.substring("start-at".length + 1);
      if (isValidNumberingValueString(value)) settings.startAt = value;
    } else if (trimmedPart.startsWith("contents")) {
      if (trimmedPart.length <= "contents".length + 1) continue;
      const tocHeadingBlockIdName = trimmedPart.substring(
        "contents".length + 1
      );
      if (isValidBlockIdSetting(tocHeadingBlockIdName)) {
        settings.contents = tocHeadingBlockIdName;
      }
    } else if (trimmedPart.startsWith("skip")) {
      if (trimmedPart.length <= "skip".length + 1) continue;
      const skipHeadingBlockIdName = trimmedPart.substring("skip".length + 1);
      if (isValidBlockIdSetting(skipHeadingBlockIdName)) {
        settings.skipHeadings = skipHeadingBlockIdName;
      }
    } else if (trimmedPart.startsWith("separator-level-1 ")) {
      const value = trimmedPart.substring("separator-level-1 ".length);
      if (isValidSeparator(value)) explicitSeparatorLevel1 = value;
    } else if (trimmedPart.startsWith("separator-level-other ")) {
      const value = trimmedPart.substring("separator-level-other ".length);
      if (isValidSeparator(value)) explicitSeparatorLevelOther = value;
    } else {
      settings = updateSettingsFromFrontMatterFormatPart(
        trimmedPart,
        settings
      );
    }
  }
  if (explicitSeparatorLevel1 !== undefined) {
    settings.separatorLevel1 = explicitSeparatorLevel1;
  }
  if (explicitSeparatorLevelOther !== undefined) {
    settings.separatorLevelOther = explicitSeparatorLevelOther;
  }
  return settings;
}

function getFrontMatterSettingsOrAlternative(frontmatter, alternativeSettings) {
  if (frontmatter !== undefined && frontmatter !== null) {
    const decompactedSettings = parseCompactFrontMatterSettings(frontmatter);
    if (decompactedSettings !== undefined) return decompactedSettings;

    const skipTopLevelEntry =
      frontmatter["number-headings-skip-top-level"] ??
      frontmatter["header-numbering-skip-top-level"];
    const skipTopLevel = isValidFlag(skipTopLevelEntry)
      ? skipTopLevelEntry
      : alternativeSettings.skipTopLevel;

    const maxLevelEntry =
      frontmatter["number-headings-max-level"] ??
      frontmatter["header-numbering-max-level"];
    const maxLevel = isValidFirstOrMaxLevel(maxLevelEntry)
      ? maxLevelEntry
      : alternativeSettings.maxLevel;

    const styleLevel1Entry = String(
      frontmatter["number-headings-style-level-1"] ??
        frontmatter["header-numbering-style-level-1"]
    );
    const styleLevel1 = isValidNumberingStyleString(styleLevel1Entry)
      ? styleLevel1Entry
      : alternativeSettings.styleLevel1;

    const styleLevelOtherEntry = String(
      frontmatter["number-headings-style-level-other"] ??
        frontmatter["header-numbering-style-level-other"]
    );
    const styleLevelOther = isValidNumberingStyleString(styleLevelOtherEntry)
      ? styleLevelOtherEntry
      : alternativeSettings.styleLevelOther;

    const separatorLevel1Entry =
      frontmatter["number-headings-separator-level-1"] ??
      frontmatter["header-numbering-separator-level-1"];
    const separatorLevel1 = isValidSeparator(separatorLevel1Entry)
      ? separatorLevel1Entry
      : alternativeSettings.separatorLevel1;

    const separatorLevelOtherEntry =
      frontmatter["number-headings-separator-level-other"] ??
      frontmatter["header-numbering-separator-level-other"];
    const separatorLevelOther = isValidSeparator(separatorLevelOtherEntry)
      ? separatorLevelOtherEntry
      : alternativeSettings.separatorLevelOther;

    const autoEntry =
      frontmatter["number-headings-auto"] ??
      frontmatter["header-numbering-auto"];
    const auto = isValidFlag(autoEntry) ? autoEntry : alternativeSettings.auto;

    return {
      ...alternativeSettings,
      skipTopLevel,
      maxLevel,
      styleLevel1,
      styleLevelOther,
      separatorLevel1,
      separatorLevelOther,
      auto,
    };
  }
  return alternativeSettings;
}

function resolveSettings(text, alternativeSettings) {
  const frontmatter = parseFrontMatter(text);
  return getFrontMatterSettingsOrAlternative(
    frontmatter === null ? undefined : frontmatter,
    alternativeSettings
  );
}

function settingsToCompactFrontMatterValue(settings) {
  if (settings.off) return "off";

  const parts = [];
  if (settings.auto) parts.push("auto");
  parts.push(`first-level ${settings.firstLevel}`);
  parts.push(`max ${settings.maxLevel}`);
  if (settings.contents && settings.contents.length > 0) {
    parts.push(`contents ${settings.contents}`);
  }
  if (settings.skipHeadings && settings.skipHeadings.length > 0) {
    parts.push(`skip ${settings.skipHeadings}`);
  }
  if (settings.startAt !== "") {
    parts.push(`start-at ${settings.startAt}`);
  }
  const skipTopLevelString = settings.skipTopLevel ? "_." : "";
  const styleBase = `${skipTopLevelString}${settings.styleLevel1}.${settings.styleLevelOther}`;
  const separatorLevel1 = settings.separatorLevel1;
  const separatorLevelOther = settings.separatorLevelOther;
  if (separatorLevel1 === separatorLevelOther) {
    parts.push(styleBase + separatorLevel1);
  } else {
    parts.push(styleBase);
    if (separatorLevel1 !== "") {
      parts.push(`separator-level-1 ${separatorLevel1}`);
    }
    if (separatorLevelOther !== "") {
      parts.push(`separator-level-other ${separatorLevelOther}`);
    }
  }
  return parts.join(", ");
}

// ---------------------------------------------------------------------------
// Front matter writing (pure, byte-preserving outside the changed line)
// ---------------------------------------------------------------------------

function formatYamlScalar(value) {
  const s = String(value);
  if (s === "") return "''";
  const unsafe =
    s !== s.trim() ||
    /[\r\n]/.test(s) ||
    /['"]/.test(s) ||
    /: |:$/.test(s) ||
    /\s#/.test(s) ||
    /^[-?:,[\]{}#&*!|>'"%@`]/.test(s);
  if (!unsafe) return s;
  return "'" + s.replace(/'/g, "''") + "'";
}

function setFrontMatterKeyInText(text, key, value) {
  const src = typeof text === "string" ? text : "";
  const scalar = formatYamlScalar(String(value));
  const newLine = `${key}: ${scalar}`;

  let bom = "";
  let contentStart = 0;
  if (src.charCodeAt(0) === 0xfeff) {
    bom = "\uFEFF";
    contentStart = 1;
  }

  const lines = scanTextLines(src, contentStart);

  let closeIdx = -1;
  if (lines.length > 0 && lines[0].text.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      const trimmed = lines[i].text.trim();
      if (trimmed === "---" || trimmed === "...") {
        closeIdx = i;
        break;
      }
    }
  }

  if (closeIdx === -1) {
    return bom + "---\n" + newLine + "\n---\n" + src.slice(contentStart);
  }

  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keyPattern = new RegExp(
    "^(?:\"" +
      escapedKey +
      "\"|'" +
      escapedKey +
      "'|" +
      escapedKey +
      ")[ \\t]*:"
  );

  let hasExisting = false;
  for (let i = 1; i < closeIdx; i++) {
    if (keyPattern.test(lines[i].text)) {
      hasExisting = true;
      break;
    }
  }

  const closeEol =
    (lines[closeIdx - 1] && lines[closeIdx - 1].eol) ||
    (lines[0] && lines[0].eol) ||
    "\n";

  let out = bom;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === closeIdx && !hasExisting) {
      out += newLine + closeEol;
    }
    if (i > 0 && i < closeIdx && keyPattern.test(line.text)) {
      out += newLine + line.eol;
    } else {
      out += line.text + line.eol;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Heading planning (ported from numbering.ts)
// ---------------------------------------------------------------------------

const ATX_HEADING_RE = /^ {0,3}(?:>\s*)*(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;
const HEADING_MARKER_RE = /^(?:[ \t]*>[ \t]?)*[ \t]*#{1,6}[ \t]+/;

function lineIndexAtOffset(doc, offset) {
  const lines = doc.lines;
  let lo = 0;
  let hi = lines.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].start <= offset) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

function parseHeadingAt(doc, heading) {
  const lineIndex = lineIndexAtOffset(doc, heading.pos);
  const line = doc.lines[lineIndex];
  const lineText = line ? line.text : "";
  const atx = ATX_HEADING_RE.exec(lineText);
  const isAtx = !!atx;
  const rawTitle = isAtx ? atx[2] : lineText.trim();
  return { lineIndex, line, lineText, isAtx, rawTitle };
}

function makeHeadingHashString(lineText) {
  if (!lineText) return undefined;
  const matches = lineText.match(/^\s{0,4}#+/g);
  if (!matches) return undefined;
  if (matches.length !== 1) {
    console.warn("Unexpected heading format: '" + lineText + "'");
    return undefined;
  }
  return matches[0].trimLeft();
}

function getHeadingMarkerLength(lineText) {
  const match = HEADING_MARKER_RE.exec(lineText);
  return match ? match[0].length : 0;
}

function cleanHeadingTextForToc(htext) {
  if (htext.includes("^")) {
    const parts = htext.split("^");
    if (parts.length > 1) return parts[0].trim();
  }
  return htext.trim();
}

function stripOldNumberingPrefix(title, lineText, prefixLen) {
  const oldPrefix = lineText.slice(0, prefixLen);
  const afterHash = oldPrefix.replace(/^\s{0,4}#+/, "").trimStart();
  if (afterHash.length === 0) return title;
  if (title.startsWith(afterHash)) return title.slice(afterHash.length);
  const trimmed = afterHash.replace(/\s+$/, "");
  if (trimmed.length > 0 && title.startsWith(trimmed)) {
    return title.slice(trimmed.length).replace(/^\s+/, "");
  }
  return title;
}

// Sort ascending and merge the only expected touch: a zero-length TOC
// insertion at the start offset of a heading prefix replacement.
function combineChanges(changes, text) {
  if (!changes.length) return [];
  const sorted = changes
    .map((c) => ({ from: c.from, to: c.to, insert: c.insert }))
    .sort((a, b) => a.from - b.from || a.to - b.to);
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    const change = sorted[i];
    const last = out[out.length - 1];
    if (!last) {
      out.push(change);
      continue;
    }
    if (change.from === last.from && last.from === last.to) {
      last.to = change.to;
      last.insert = last.insert + change.insert;
      continue;
    }
    if (change.from < last.to) {
      const between =
        change.from >= last.to ? text.slice(last.to, change.from) : "";
      last.insert = last.insert + between + change.insert;
      last.to = Math.max(last.to, change.to);
      continue;
    }
    out.push(change);
  }
  return out;
}

function planNumbering(doc, headings, settings, prefixSettings) {
  const list = Array.isArray(headings) ? headings : [];
  const recognitionSettings = prefixSettings || settings;
  const supportFlags = createSupportFlagsFromSettings(
    recognitionSettings.styleLevel1,
    recognitionSettings.styleLevelOther
  );

  let previousLevel = 1;
  let numberingStack = [
    startAtOrZerothInStyle(settings.startAt, settings.styleLevel1),
  ];
  if (settings.firstLevel > 1) {
    previousLevel = settings.firstLevel;
  } else if (settings.skipTopLevel) {
    previousLevel = 2;
  }

  const infos = list.map((heading) => parseHeadingAt(doc, heading));
  const numberingChanges = [];
  const postTexts = [];

  for (let i = 0; i < list.length; i++) {
    const heading = list[i];
    const info = infos[i];
    const level = heading.level;
    const cleanText = String(heading.text == null ? "" : heading.text).trim();

    // Handle skipped & ignored levels.
    if (settings.firstLevel > level || (settings.skipTopLevel && level === 1)) {
      numberingStack = [
        startAtOrZerothInStyle(settings.startAt, settings.styleLevel1),
      ];
      if (settings.firstLevel > 1) {
        previousLevel = settings.firstLevel;
      } else if (settings.skipTopLevel) {
        previousLevel = 2;
      }
      postTexts.push(cleanText);
      continue;
    }

    // Handle skipped headings.
    if (
      settings.skipHeadings.length > 0 &&
      info.rawTitle.endsWith(settings.skipHeadings)
    ) {
      postTexts.push(cleanText);
      continue;
    }

    // Adjust numbering stack.
    if (level === previousLevel) {
      const x = numberingStack.pop();
      if (x !== undefined) numberingStack.push(nextNumberingToken(x));
    } else if (level < previousLevel) {
      for (let j = previousLevel; j > level; j--) numberingStack.pop();
      const x = numberingStack.pop();
      if (x !== undefined) numberingStack.push(nextNumberingToken(x));
    } else if (level > previousLevel) {
      for (let j = previousLevel; j < level; j++) {
        numberingStack.push(firstNumberingTokenInStyle(settings.styleLevelOther));
      }
    }
    previousLevel = level;

    if (level > settings.maxLevel) {
      postTexts.push(cleanText);
      continue;
    }

    const isTopLevel = numberingStack.length === 1;
    const numberingStyle = isTopLevel
      ? settings.styleLevel1
      : settings.styleLevelOther;
    const prefixString = makeNumberingString(numberingStack, numberingStyle);
    let editable = false;
    let numberedText = cleanText;

    if (info.isAtx && info.line) {
      const lineText = info.lineText;
      const hashString = makeHeadingHashString(lineText);
      const prefixRange =
        hashString !== undefined
          ? findRangeInHeaderString(lineText, info.lineIndex, supportFlags)
          : undefined;
      if (hashString !== undefined && prefixRange !== undefined) {
        editable = true;
        const prefixLen = prefixRange.to.ch;
        const separator = isTopLevel
          ? settings.separatorLevel1
          : settings.separatorLevelOther;
        const markerLen = getHeadingMarkerLength(lineText);
        const prefixEnd = Math.max(prefixLen, markerLen);
        const previousNumbering = lineText.slice(markerLen, prefixEnd);
        const newNumbering =
          prefixString.slice(1) + separator + " ";
        if (previousNumbering !== newNumbering) {
          numberingChanges.push({
            from: info.line.start + markerLen,
            to: info.line.start + prefixEnd,
            insert: newNumbering,
          });
        }
        const title = stripOldNumberingPrefix(cleanText, lineText, prefixLen);
        numberedText = (
          prefixString +
          separator +
          " " +
          title
        ).trim();
      }
    }

    postTexts.push(editable ? numberedText : cleanText);
  }

  const tocChanges = [];
  if (isNonEmptyBlockId(settings.contents)) {
    let tocHeadingIndex = -1;
    for (let i = 0; i < list.length; i++) {
      if (infos[i].rawTitle.endsWith(settings.contents)) {
        tocHeadingIndex = i;
      }
    }

    if (tocHeadingIndex !== -1) {
      let initialHeadingLevel = 1;
      if (list.length > 0) initialHeadingLevel = list[0].level;

      const entries = [];
      for (let i = 0; i < list.length; i++) {
        const level = list[i].level;
        const tocText = postTexts[i];
        const cleanTocText = cleanHeadingTextForToc(tocText);
        const indent = "\t".repeat(Math.max(0, level - initialHeadingLevel));
        entries.push(
          indent + "- [[" + "#" + tocText + "|" + cleanTocText + "]]"
        );
      }

      const tocBuilder = entries.length
        ? "\n" + entries.join("\n") + "\n"
        : "";

      const tocLine = infos[tocHeadingIndex].lineIndex;
      const startingLine = tocLine + 1;
      const fromOffset =
        startingLine < doc.lines.length
          ? doc.lines[startingLine].start
          : doc.text.length;

      let endingLine = startingLine;
      let foundList = false;
      const lastLine = doc.lines.length - 1;
      for (;; endingLine++) {
        const line =
          endingLine >= 0 && endingLine < doc.lines.length
            ? doc.lines[endingLine].text
            : undefined;
        if (line === undefined || endingLine > lastLine) {
          endingLine = startingLine;
          break;
        }
        const trimmedLineText = line.trimStart();
        if (foundList) {
          if (!trimmedLineText.startsWith("-")) break;
          if (trimmedLineText.startsWith("#")) break;
        } else {
          if (trimmedLineText.startsWith("-")) {
            foundList = true;
          } else if (trimmedLineText.trim() === "") {
            continue;
          } else {
            endingLine = startingLine;
            break;
          }
        }
      }

      const toOffset =
        endingLine < doc.lines.length
          ? doc.lines[endingLine].start
          : doc.text.length;
      const previousText = doc.text.slice(fromOffset, toOffset);
      if (previousText !== tocBuilder) {
        tocChanges.push({
          from: fromOffset,
          to: toOffset,
          insert: tocBuilder,
        });
      }
    }
  }

  return combineChanges(numberingChanges.concat(tocChanges), doc.text);
}

function planRemoveNumbering(doc, headings) {
  const list = Array.isArray(headings) ? headings : [];
  const flags = { alphabet: true, roman: true, chinese: true };
  const changes = [];

  for (let i = 0; i < list.length; i++) {
    const info = parseHeadingAt(doc, list[i]);
    if (!info.isAtx || !info.line) continue;
    const lineText = info.lineText;
    const hashString = makeHeadingHashString(lineText);
    if (hashString === undefined) continue;
    const prefixRange = findRangeInHeaderString(lineText, info.lineIndex, flags);
    if (prefixRange === undefined) continue;
    const prefixLen = prefixRange.to.ch;
    const markerLen = getHeadingMarkerLength(lineText);
    const prefixEnd = Math.max(prefixLen, markerLen);
    if (lineText.slice(markerLen, prefixEnd).length > 0) {
      changes.push({
        from: info.line.start + markerLen,
        to: info.line.start + prefixEnd,
        insert: "",
      });
    }
  }

  return combineChanges(changes, doc.text);
}

// ---------------------------------------------------------------------------
// Activation shell
// ---------------------------------------------------------------------------

let lastResult = null;
let doneHandle = null;
let cleanupFns = [];

function hasOpenDocument(ctx) {
  try {
    if (ctx.tabs && typeof ctx.tabs.active === "function") {
      const activeTab = ctx.tabs.active();
      if (activeTab !== undefined) {
        return activeTab !== null;
      }
    }
    const cursor = ctx.active.cursor();
    return cursor !== null && cursor !== undefined;
  } catch (error) {
    return false;
  }
}

function isReadOnlyDocument(ctx) {
  try {
    return (
      typeof ctx.active.isReadOnly === "function" &&
      ctx.active.isReadOnly() === true
    );
  } catch (error) {
    return false;
  }
}

function getActivePath(ctx) {
  try {
    const path = ctx.active.path();
    return typeof path === "string" && path.length > 0 ? path : null;
  } catch (error) {
    return null;
  }
}

function reportError(ctx, t, error) {
  console.warn("[number-headings]", error);
  const detail =
    error && error.message
      ? String(error.message)
      : String(error == null ? "" : error);
  const message =
    t("notice.error", "Number Headings error: ", "标题编号出错：") + detail;
  try {
    ctx.ui.notice(message, { kind: "error" });
  } catch (noticeError) {
    console.warn("[number-headings]", noticeError);
  }
}

module.exports = {
  async activate(ctx) {
    const t = (key, en, zh) => ctx.i18n?.t(key, { en, zh }) ?? en;

    lastResult = null;
    doneHandle = null;
    cleanupFns = [];

    let alive = true;
    let applying = false;
    let pathTimerId = null;
    let startupTimerId = null;
    let debouncedCheck = null;

    let globalSettings = normalizeSettings(null);
    let storedSettings = null;
    try {
      storedSettings = await ctx.settings.get();
      globalSettings = normalizeSettings(storedSettings);
    } catch (error) {
      console.warn("[number-headings] Failed to load settings:", error);
    }

    function scheduleAutoCheck() {
      if (!alive) return;
      try {
        if (debouncedCheck) debouncedCheck();
      } catch (error) {
        console.warn("[number-headings] Failed to schedule auto numbering:", error);
      }
    }

    async function applyChangesGuarded(changes) {
      applying = true;
      try {
        await ctx.active.applyChanges(changes, {
          source: "api",
          userEvent: "input.plugin.number-headings",
        });
      } finally {
        applying = false;
      }
    }

    async function checkAutoNumbering() {
      if (!alive || applying) return;
      try {
        if (!hasOpenDocument(ctx)) return;
        if (isReadOnlyDocument(ctx)) return;
        const text = ctx.active.text();
        const settings = resolveSettings(text, globalSettings);
        if (settings.off || !settings.auto) return;
        // Skip headings with no title yet (e.g. a freshly typed "# "): numbering
        // them in Morz would leave the caret before the inserted number, so the
        // following typed title would land in front of it.
        const headings = (ctx.active.headings() || []).filter(
          (heading) =>
            String(heading.text == null ? "" : heading.text).trim() !== ""
        );
        if (headings.length === 0) return;
        const doc = indexText(text);
        const changes = planNumbering(doc, headings, settings);
        if (changes.length === 0) return;
        if (applying) return;
        await applyChangesGuarded(changes);
      } catch (error) {
        applying = false;
        console.warn("[number-headings] Automatic numbering failed:", error);
      }
    }

    async function writeCompactSettings(path, value) {
      if (!ctx.vault || typeof ctx.vault.process !== "function") {
        throw new Error("ctx.vault.process is not available");
      }
      await ctx.vault.process(path, (current) =>
        setFrontMatterKeyInText(current, "number headings", value)
      );
    }

    function hideDoneDialog() {
      try {
        if (doneHandle && typeof doneHandle.hide === "function") doneHandle.hide();
      } catch (error) {
        console.warn("[number-headings] Failed to hide dialog:", error);
      }
    }

    const styleOptions = [
      ["1", t("settings.style.numeric", "1 (Numbers)", "1（数字）")],
      ["A", t("settings.style.alphabet", "A (Letters)", "A（字母）")],
      ["I", t("settings.style.roman", "I (Roman numerals)", "I（罗马数字）")],
      ["一", t("settings.style.chinese", "一 (Chinese numerals)", "一（中文数字）")],
    ];

    function separatorOptionsLevel1(style) {
      return buildSeparatorOptions(t, separatorExampleLevel1(style));
    }

    function separatorOptionsOther(style) {
      return buildSeparatorOptions(t, separatorExampleOther(style));
    }

    const dialogFields = [
      {
        key: "skipTopLevel",
        kind: "checkbox",
        label: t(
          "dialog.row.skipTopLevel",
          "Skip top heading level",
          "跳过最高标题级别"
        ),
      },
      {
        key: "firstLevel",
        kind: "number",
        min: 1,
        max: 6,
        label: t(
          "dialog.row.firstLevel",
          "First heading level",
          "起始标题级别"
        ),
      },
      {
        key: "startAt",
        kind: "text",
        placeholder: t("dialog.defaultValue", "(default)", "（默认）"),
        label: t(
          "dialog.row.startAt",
          "Start numbering first heading at",
          "首个标题起始编号"
        ),
      },
      {
        key: "maxLevel",
        kind: "number",
        min: 1,
        max: 6,
        label: t(
          "dialog.row.maxLevel",
          "Maximum heading level",
          "最大标题级别"
        ),
      },
      {
        key: "styleLevel1",
        kind: "select",
        options: styleOptions,
        label: t(
          "dialog.row.styleLevel1",
          "Style for level 1 headings",
          "一级标题样式"
        ),
      },
      {
        key: "styleLevelOther",
        kind: "select",
        options: styleOptions,
        label: t(
          "dialog.row.styleLevelOther",
          "Style for lower level headings (below level 1)",
          "一级以下标题样式"
        ),
      },
      {
        key: "separatorLevel1",
        kind: "select",
        label: t(
          "dialog.row.separatorLevel1",
          "Separator style for level 1 headings",
          "一级标题分隔符样式"
        ),
      },
      {
        key: "separatorLevelOther",
        kind: "select",
        label: t(
          "dialog.row.separatorLevelOther",
          "Separator style for lower level headings (below level 1)",
          "一级以下标题分隔符样式"
        ),
      },
      {
        key: "contents",
        kind: "text",
        placeholder: t("dialog.noneValue", "(none)", "（无）"),
        label: t(
          "dialog.row.contents",
          "Table of Contents Anchor",
          "目录锚点"
        ),
      },
      {
        key: "skipHeadings",
        kind: "text",
        placeholder: t("dialog.noneValue", "(none)", "（无）"),
        label: t(
          "dialog.row.skipHeadings",
          "Skip Headings Anchor",
          "跳过标题锚点"
        ),
      },
    ];

    function applySelectOptions(control, options, selectedValue) {
      while (control.firstChild) control.removeChild(control.firstChild);
      for (let i = 0; i < options.length; i++) {
        const option = document.createElement("option");
        option.value = options[i][0];
        option.textContent = options[i][1];
        control.append(option);
      }
      control.value = selectedValue == null ? "" : String(selectedValue);
    }

    function createDialogControl(field, value, optionsOverride) {
      let control;
      if (field.kind === "checkbox") {
        control = document.createElement("input");
        control.type = "checkbox";
        control.checked = value === true;
        control.className = "nh-dialog-control nh-dialog-checkbox";
      } else if (field.kind === "select") {
        control = document.createElement("select");
        control.className = "nh-dialog-control";
        applySelectOptions(control, optionsOverride || field.options || [], value);
      } else {
        control = document.createElement("input");
        control.type = field.kind === "number" ? "number" : "text";
        control.className = "nh-dialog-control";
        if (field.kind === "number") {
          control.min = String(field.min);
          control.max = String(field.max);
          control.step = "1";
        } else if (field.placeholder) {
          control.placeholder = field.placeholder;
        }
        control.value = value == null ? "" : String(value);
      }
      control.name = field.key;
      control.setAttribute("data-setting", field.key);
      control.setAttribute("aria-label", field.label);
      return control;
    }

    function readDialogSettings(controls, baseSettings) {
      const editedValues = {};
      for (let i = 0; i < dialogFields.length; i++) {
        const field = dialogFields[i];
        const control = controls[field.key];
        if (!control) {
          return {
            error: t(
              "notice.invalidDialogSettings",
              "Some settings are invalid. Check the values and try again.",
              "部分设置无效，请检查后重试。"
            ),
          };
        }
        if (field.kind === "checkbox") {
          editedValues[field.key] = control.checked === true;
        } else if (field.kind === "number") {
          const raw = String(
            control.value == null ? "" : control.value
          ).trim();
          const num = raw === "" ? NaN : Number(raw);
          if (!isIntegerLevel(num)) {
            return {
              error: t(
                "notice.invalidLevel",
                "First and maximum heading levels must be whole numbers from 1 to 6.",
                "起始标题级别和最大标题级别必须是 1 到 6 的整数。"
              ),
            };
          }
          editedValues[field.key] = num;
        } else if (field.kind === "select") {
          const raw = String(control.value == null ? "" : control.value);
          if (
            field.key === "styleLevel1" ||
            field.key === "styleLevelOther"
          ) {
            if (!isValidNumberingStyleString(raw)) {
              return {
                error: t(
                  "notice.invalidStyle",
                  "Choose a valid heading numbering style.",
                  "请选择有效的标题编号样式。"
                ),
              };
            }
          } else if (
            field.key === "separatorLevel1" ||
            field.key === "separatorLevelOther"
          ) {
            if (!isValidSeparator(raw)) {
              return {
                error: t(
                  "notice.invalidSeparator",
                  "Choose a valid separator style.",
                  "请选择有效的分隔符样式。"
                ),
              };
            }
          } else {
            return {
              error: t(
                "notice.invalidDialogSettings",
                "Some settings are invalid. Check the values and try again.",
                "部分设置无效，请检查后重试。"
              ),
            };
          }
          editedValues[field.key] = raw;
        } else {
          const trimmed = String(
            control.value == null ? "" : control.value
          ).trim();
          if (field.key === "startAt") {
            if (trimmed !== "" && !isValidNumberingValueString(trimmed)) {
              return {
                error: t(
                  "notice.invalidStartAt",
                  "Start numbering value is invalid. Use numbers, a single capital letter, Roman numerals, or Chinese numerals.",
                  "起始编号值无效，请使用数字、单个大写字母、罗马数字或中文数字。"
                ),
              };
            }
          } else if (
            field.key === "contents" ||
            field.key === "skipHeadings"
          ) {
            if (trimmed !== "" && !isValidBlockIdSetting(trimmed)) {
              return {
                error: t(
                  "notice.invalidAnchor",
                  "Contents and skip anchors must start with ^ (for example ^toc).",
                  "目录锚点和跳过锚点必须以 ^ 开头（例如 ^toc）。"
                ),
              };
            }
          } else {
            return {
              error: t(
                "notice.invalidDialogSettings",
                "Some settings are invalid. Check the values and try again.",
                "部分设置无效，请检查后重试。"
              ),
            };
          }
          editedValues[field.key] = trimmed;
        }
      }
      return {
        settings: normalizeSettings({ ...baseSettings, ...editedValues }),
      };
    }

    function getPriorDialogSettings() {
      return lastResult && lastResult.settings
        ? lastResult.settings
        : DEFAULT_SETTINGS;
    }

    function notifyUntitled() {
      ctx.ui.notice(
        t(
          "notice.untitled",
          "Save or name the document first.",
          "请先保存或命名文档。"
        ),
        { kind: "error" }
      );
    }

    function notifyReadOnly() {
      ctx.ui.notice(
        t(
          "notice.readOnly",
          "This document is read-only; numbering cannot be changed.",
          "本文档为只读，无法修改标题编号。"
        ),
        { kind: "error" }
      );
    }

    function parseDialogControls(controls, priorSettings) {
      const parsed = readDialogSettings(controls, priorSettings);
      if (parsed.error) {
        ctx.ui.notice(parsed.error, { kind: "warning" });
        return null;
      }
      return parsed.settings;
    }

    async function persistDialogSettings(
      path,
      editedSettings,
      priorSettings,
      addAuto
    ) {
      const text = ctx.active.text();
      const headings = ctx.active.headings() || [];
      const doc = indexText(text);
      const changes = planNumbering(
        doc,
        headings,
        editedSettings,
        priorSettings
      );
      if (changes.length > 0) await applyChangesGuarded(changes);
      lastResult = { settings: editedSettings };
      const toSave = addAuto
        ? { ...editedSettings, auto: true }
        : editedSettings;
      const value = settingsToCompactFrontMatterValue(toSave);
      await writeCompactSettings(path, value);
      hideDoneDialog();
      ctx.ui.notice(
        addAuto
          ? t(
              "notice.savedAuto",
              "Settings saved to front matter. Automatic numbering is enabled.",
              "设置已保存到 front matter，并已启用自动编号。"
            )
          : t(
              "notice.saved",
              "Settings saved to front matter.",
              "设置已保存到 front matter。"
            ),
        { kind: "success" }
      );
      if (toSave.auto) scheduleAutoCheck();
    }

    async function applyFromDialog(controls) {
      try {
        const priorSettings = getPriorDialogSettings();
        const editedSettings = parseDialogControls(controls, priorSettings);
        if (!editedSettings) return;
        if (settingsEqual(editedSettings, priorSettings)) {
          hideDoneDialog();
          return;
        }
        const path = getActivePath(ctx);
        if (!path) {
          notifyUntitled();
          return;
        }
        if (isReadOnlyDocument(ctx)) {
          notifyReadOnly();
          return;
        }
        await persistDialogSettings(path, editedSettings, priorSettings, false);
      } catch (error) {
        reportError(ctx, t, error);
      }
    }

    async function saveFromDialog(controls, addAuto) {
      try {
        const path = getActivePath(ctx);
        if (!path) {
          notifyUntitled();
          return;
        }
        if (isReadOnlyDocument(ctx)) {
          notifyReadOnly();
          return;
        }
        const priorSettings = getPriorDialogSettings();
        const editedSettings = parseDialogControls(controls, priorSettings);
        if (!editedSettings) return;
        await persistDialogSettings(path, editedSettings, priorSettings, addAuto);
      } catch (error) {
        reportError(ctx, t, error);
      }
    }

    function renderDoneDialog() {
      const root = document.createElement("div");
      root.className = "nh-dialog-root";

      const head = document.createElement("div");
      head.className = "nh-dialog-head";
      const title = document.createElement("span");
      title.className = "nh-dialog-title";
      title.textContent = t(
        "dialog.title",
        "Number Headings - Successfully Completed",
        "标题编号 - 已完成"
      );
      const close = document.createElement("button");
      close.type = "button";
      close.className = "icon-button nh-dialog-close";
      close.textContent = "×";
      const closeLabel = t("dialog.close", "Close", "关闭");
      close.setAttribute("aria-label", closeLabel);
      close.title = closeLabel;
      close.addEventListener("click", () => hideDoneDialog());
      head.append(title, close);
      root.append(head);

      const content = document.createElement("div");
      content.className = "nh-dialog-content";
      root.append(content);

      const settings =
        lastResult && lastResult.settings ? lastResult.settings : DEFAULT_SETTINGS;

      const message = document.createElement("div");
      message.className = "nh-dialog-message";
      message.textContent = t(
        "dialog.message",
        "Successfully updated all heading numbers in the document, using the settings below. Settings edited here are written to this document's front matter and never change the plugin's global settings; clicking No closes the dialog as before when nothing changed, or renumbers this document and saves the edited settings to its front matter when they changed. Clicking Yes renumbers this document and saves the settings to its front matter.",
        "已按以下设置更新文档中的全部标题编号。在此修改的设置会写入本文档的 front matter，且不会更改插件的全局设置；未修改设置时点击「否」只会关闭对话框，修改后点击「否」会按修改后的设置重新编号本文档并保存到其 front matter；点击「是」会按修改后的设置重新编号本文档并保存到其 front matter。"
      );
      content.append(message);

      const summary = document.createElement("div");
      summary.className = "nh-dialog-summary";
      const dialogControls = {};

      for (let i = 0; i < dialogFields.length; i++) {
        const field = dialogFields[i];
        const row = document.createElement("div");
        row.className = "nh-dialog-row";
        const label = document.createElement("span");
        label.className = "nh-dialog-row-label";
        label.textContent = field.label;
        let options = null;
        if (field.key === "separatorLevel1") {
          options = separatorOptionsLevel1(settings.styleLevel1);
        } else if (field.key === "separatorLevelOther") {
          options = separatorOptionsOther(settings.styleLevelOther);
        }
        const control = createDialogControl(field, settings[field.key], options);
        dialogControls[field.key] = control;
        row.append(label, control);
        summary.append(row);
      }
      content.append(summary);

      const bindSeparatorOptions = (styleKey, separatorKey, buildOptions) => {
        const styleControl = dialogControls[styleKey];
        const separatorControl = dialogControls[separatorKey];
        if (!styleControl || !separatorControl) return;
        styleControl.addEventListener("change", () => {
          applySelectOptions(
            separatorControl,
            buildOptions(styleControl.value),
            separatorControl.value
          );
        });
      };
      bindSeparatorOptions(
        "styleLevel1",
        "separatorLevel1",
        separatorOptionsLevel1
      );
      bindSeparatorOptions(
        "styleLevelOther",
        "separatorLevelOther",
        separatorOptionsOther
      );

      const question = document.createElement("div");
      question.className = "nh-dialog-question";
      question.textContent = t(
        "dialog.question",
        "Do you want to save these settings in the document's front matter?",
        "要将这些设置保存到文档的 front matter 吗？"
      );
      content.append(question);

      const buttonRow = document.createElement("div");
      buttonRow.className = "nh-dialog-buttons";

      const makeButton = (labelText, className, onClick) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = className;
        button.textContent = labelText;
        button.addEventListener("click", onClick);
        return button;
      };

      buttonRow.append(
        makeButton(
          t("dialog.button.no", "No", "否"),
          "button",
          () => {
            void applyFromDialog(dialogControls);
          }
        ),
        makeButton(
          t(
            "dialog.button.yes",
            "Yes, save settings in document",
            "是，保存设置到文档"
          ),
          "button",
          () => {
            void saveFromDialog(dialogControls, false);
          }
        ),
        makeButton(
          t(
            "dialog.button.yesAuto",
            "Yes, save settings in document, and automatically number",
            "是，保存设置到文档并自动编号"
          ),
          "button button-primary",
          () => {
            void saveFromDialog(dialogControls, true);
          }
        )
      );
      content.append(buttonRow);

      return root;
    }

    async function runNumbering(showOptions) {
      try {
        if (!hasOpenDocument(ctx)) {
          ctx.ui.notice(
            t(
              "notice.noDocument",
              "Open a Markdown document first.",
              "请先打开一个 Markdown 文档。"
            ),
            { kind: "error" }
          );
          return;
        }
        const text = ctx.active.text();
        const headings = ctx.active.headings() || [];
        const settings = resolveSettings(text, globalSettings);

        if (settings.off) {
          if (showOptions) {
            ctx.ui.notice(
              t(
                "notice.off",
                "Numbering is turned off for this document.",
                "本文档已关闭标题编号。"
              ),
              { kind: "warning" }
            );
          }
          return;
        }

        if (isReadOnlyDocument(ctx)) {
          ctx.ui.notice(
            t(
              "notice.readOnly",
              "This document is read-only; numbering cannot be changed.",
              "本文档为只读，无法修改标题编号。"
            ),
            { kind: "error" }
          );
          return;
        }

        const doc = indexText(text);
        const changes = planNumbering(doc, headings, settings);
        if (changes.length > 0) await applyChangesGuarded(changes);

        if (showOptions) {
          lastResult = { settings };
          if (doneHandle) {
            if (typeof doneHandle.show === "function") doneHandle.show();
            if (typeof doneHandle.refresh === "function") doneHandle.refresh();
          }
        }
      } catch (error) {
        reportError(ctx, t, error);
      }
    }

    // Settings schema -------------------------------------------------------

    const groupRange = t("settings.group.range", "Heading range", "标题范围");
    const groupStyle = t("settings.group.style", "Numbering style", "编号样式");
    const groupAuto = t("settings.group.auto", "Automatic numbering", "自动编号");
    const groupAnchors = t("settings.group.anchors", "Anchors", "锚点");

    const settingsSchema = [
      {
        key: "skipTopLevel",
        type: "boolean",
        group: groupRange,
        label: t("settings.skipTopLevel.label", "Skip top heading level", "跳过最高标题级别"),
        help: t(
          "settings.skipTopLevel.help",
          "If selected, numbering will not be applied to the top heading level.",
          "选中后，编号不会应用到最高一级标题。"
        ),
        value: DEFAULT_SETTINGS.skipTopLevel,
      },
      {
        key: "firstLevel",
        type: "number",
        min: 1,
        max: 6,
        group: groupRange,
        label: t("settings.firstLevel.label", "First heading level", "起始标题级别"),
        help: t(
          "settings.firstLevel.help",
          "First heading level to number (1-6).",
          "要编号的起始标题级别（1-6）。"
        ),
        value: DEFAULT_SETTINGS.firstLevel,
      },
      {
        key: "maxLevel",
        type: "number",
        min: 1,
        max: 6,
        group: groupRange,
        label: t("settings.maxLevel.label", "Maximum heading level", "最大标题级别"),
        help: t(
          "settings.maxLevel.help",
          "Maximum heading level to number (1-6).",
          "要编号的最大标题级别（1-6）。"
        ),
        value: DEFAULT_SETTINGS.maxLevel,
      },
      {
        key: "startAt",
        type: "text",
        group: groupRange,
        label: t("settings.startAt.label", "Start numbering at", "起始编号值"),
        help: t(
          "settings.startAt.help",
          "Start numbering the first heading level from this value. For example 1, A, I, or 一.",
          "起始标题级别的编号从这个值开始，例如 1、A、I 或 一。"
        ),
        placeholder: t("settings.startAt.placeholder", "1 / A / I / 一", "1 / A / I / 一"),
        value: DEFAULT_SETTINGS.startAt,
      },
      {
        key: "styleLevel1",
        type: "select",
        group: groupStyle,
        label: t(
          "settings.styleLevel1.label",
          "Style for level 1 headings",
          "一级标题样式"
        ),
        help: t(
          "settings.styleLevel1.help",
          "Numbering style for level 1 headings: 1 for numbers, A for capital letters, I for Roman numerals, 一 for Chinese numerals.",
          "一级标题的编号样式：1 为数字，A 为大写字母，I 为罗马数字，一 为中文数字。"
        ),
        options: styleOptions,
        value: DEFAULT_SETTINGS.styleLevel1,
      },
      {
        key: "styleLevelOther",
        type: "select",
        group: groupStyle,
        label: t(
          "settings.styleLevelOther.label",
          "Style for lower level headings (below level 1)",
          "一级以下标题样式"
        ),
        help: t(
          "settings.styleLevelOther.help",
          "Numbering style for headings below level 1.",
          "一级以下标题的编号样式。"
        ),
        options: styleOptions,
        value: DEFAULT_SETTINGS.styleLevelOther,
      },
      {
        key: "separatorLevel1",
        type: "select",
        group: groupStyle,
        label: t(
          "settings.separatorLevel1.label",
          "Separator style for level 1 headings",
          "一级标题分隔符样式"
        ),
        help: t(
          "settings.separatorLevel1.help",
          "Text placed between a level 1 heading number and its text.",
          "放在一级标题编号与标题文字之间的分隔符。"
        ),
        value: DEFAULT_SETTINGS.separatorLevel1,
      },
      {
        key: "separatorLevelOther",
        type: "select",
        group: groupStyle,
        label: t(
          "settings.separatorLevelOther.label",
          "Separator style for lower level headings (below level 1)",
          "一级以下标题分隔符样式"
        ),
        help: t(
          "settings.separatorLevelOther.help",
          "Text placed between a lower-level heading number and its text.",
          "放在一级以下标题编号与标题文字之间的分隔符。"
        ),
        value: DEFAULT_SETTINGS.separatorLevelOther,
      },
      {
        key: "auto",
        type: "boolean",
        group: groupAuto,
        label: t("settings.auto.label", "Automatic numbering", "自动编号"),
        help: t(
          "settings.auto.help",
          "Automatically number documents when they are opened or edited.",
          "在打开或编辑文档时自动为其标题编号。"
        ),
        value: DEFAULT_SETTINGS.auto,
      },
      {
        key: "contents",
        type: "text",
        group: groupAnchors,
        label: t(
          "settings.contents.label",
          "Table of Contents anchor",
          "目录锚点"
        ),
        help: t(
          "settings.contents.help",
          "Anchor at the end of the heading under which a table of contents is inserted. For example ^toc.",
          "添加在标题末尾的锚点，插件会在该标题下插入目录，例如 ^toc。"
        ),
        placeholder: "^toc",
        value: DEFAULT_SETTINGS.contents,
      },
      {
        key: "skipHeadings",
        type: "text",
        group: groupAnchors,
        label: t(
          "settings.skipHeadings.label",
          "Skip headings anchor",
          "跳过标题锚点"
        ),
        help: t(
          "settings.skipHeadings.help",
          "Anchor at the end of headings that should not be numbered. For example ^skipped.",
          "添加在标题末尾的锚点，带有该锚点的标题不会被编号，例如 ^skipped。"
        ),
        placeholder: "^skipped",
        value: DEFAULT_SETTINGS.skipHeadings,
      },
    ];

    function buildSettingsSchema() {
      return settingsSchema.map((entry) => {
        if (entry.key === "separatorLevel1") {
          return {
            ...entry,
            options: separatorOptionsLevel1(globalSettings.styleLevel1),
          };
        }
        if (entry.key === "separatorLevelOther") {
          return {
            ...entry,
            options: separatorOptionsOther(globalSettings.styleLevelOther),
          };
        }
        return entry;
      });
    }

    ctx.settings.defineSchema(buildSettingsSchema());

    if (
      storedSettings &&
      typeof ctx.settings.set === "function" &&
      isValidSeparator(storedSettings.separator) &&
      storedSettings.separator !== ""
    ) {
      const patch = {};
      if (!isValidSeparator(storedSettings.separatorLevel1)) {
        patch.separatorLevel1 = storedSettings.separator;
      }
      if (!isValidSeparator(storedSettings.separatorLevelOther)) {
        patch.separatorLevelOther = storedSettings.separator;
      }
      if (Object.keys(patch).length > 0) {
        try {
          await ctx.settings.set(patch);
        } catch (error) {
          console.warn("[number-headings] Failed to migrate separator setting:", error);
        }
      }
    }

    if (typeof ctx.settings.onChange === "function") {
      ctx.settings.onChange(async () => {
        try {
          const previousStyleLevel1 = globalSettings.styleLevel1;
          const previousStyleLevelOther = globalSettings.styleLevelOther;
          globalSettings = normalizeSettings(await ctx.settings.get());
          if (
            globalSettings.styleLevel1 !== previousStyleLevel1 ||
            globalSettings.styleLevelOther !== previousStyleLevelOther
          ) {
            ctx.settings.defineSchema(buildSettingsSchema());
          }
          scheduleAutoCheck();
        } catch (error) {
          console.warn("[number-headings] Failed to reload settings:", error);
        }
      });
    }

    // Result dialog ---------------------------------------------------------

    const dialogCss = `
      .ty-floating.nh-dialog-card {
        position: fixed;
        top: 50%;
        left: 50%;
        right: auto;
        bottom: auto;
        transform: translate(-50%, -50%);
        box-sizing: border-box;
        width: min(460px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
        display: none;
        flex-direction: column;
        overflow: hidden;
        background: var(--ui-bg, var(--background-primary, Canvas));
        color: var(--ui-text, var(--text-normal, CanvasText));
        border: 1px solid var(--ui-border, var(--background-modifier-border, currentColor));
        border-radius: var(--mz-radius-lg, 12px);
        box-shadow: var(--shadow-l, none);
        font-family: var(--ui-font, var(--font-interface, sans-serif));
      }
      .ty-floating.nh-dialog-card.visible { display: flex; }
      .ty-floating.nh-dialog-card .ty-outline-title,
      .ty-floating.nh-dialog-card .ty-outline-launcher { display: none !important; }
      .ty-floating.nh-dialog-card .nh-dialog-body { padding: 0; overflow: auto; min-height: 0; }
      .nh-dialog-root { display: flex; flex-direction: column; min-height: 0; }
      .nh-dialog-head {
        display: flex; align-items: center; justify-content: space-between;
        gap: var(--mz-space-2, 8px); padding: var(--mz-space-2, 8px) var(--mz-space-2, 8px) var(--mz-space-2, 8px) var(--mz-space-3, 12px);
        border-bottom: 1px solid var(--ui-border, var(--background-modifier-border, transparent));
      }
      .nh-dialog-title { font-weight: 600; font-size: var(--mz-font-size-md, 14px); color: var(--ui-strong, var(--ui-text)); }
      .nh-dialog-close { flex: none; }
      .nh-dialog-content {
        display: flex; flex-direction: column; gap: var(--mz-space-3, 12px);
        padding: var(--mz-space-4, 16px); overflow: auto; min-height: 0;
        font-size: var(--mz-font-size-sm, 13px);
      }
      .nh-dialog-message { line-height: 1.5; }
      .nh-dialog-summary {
        display: flex; flex-direction: column;
        gap: var(--mz-space-2, 8px);
        padding: var(--mz-space-2, 8px) var(--mz-space-3, 12px);
        border: 1px solid var(--ui-border, var(--background-modifier-border, currentColor));
        border-radius: var(--mz-radius-sm, 6px);
      }
      .nh-dialog-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(140px, 1.3fr);
        gap: var(--mz-space-1, 4px) var(--mz-space-3, 12px);
        align-items: center;
      }
      .nh-dialog-row-label {
        color: var(--ui-text-muted, var(--text-muted, inherit));
        word-break: break-word;
      }
      .nh-dialog-control {
        font: inherit;
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        padding: var(--mz-space-1, 4px) var(--mz-space-2, 8px);
        color: var(--ui-text, var(--text-normal, CanvasText));
        background: var(--ui-bg, var(--background-primary, Canvas));
        border: 1px solid var(--ui-border, var(--background-modifier-border, currentColor));
        border-radius: var(--mz-radius-sm, 6px);
      }
      .nh-dialog-control option {
        color: var(--ui-text, var(--text-normal, CanvasText));
        background: var(--ui-bg, var(--background-primary, Canvas));
      }
      .nh-dialog-control:focus-visible {
        outline: 2px solid var(--ui-accent, var(--mz-accent, var(--interactive-accent, currentColor)));
        outline-offset: 1px;
      }
      .nh-dialog-checkbox {
        width: auto;
        min-width: 0;
        padding: 0;
        justify-self: start;
        accent-color: var(--ui-accent, var(--mz-accent, var(--interactive-accent, currentColor)));
      }
      .nh-dialog-question { font-weight: 600; line-height: 1.5; }
      .nh-dialog-buttons {
        display: flex; flex-wrap: wrap; gap: var(--mz-space-2, 8px);
        justify-content: flex-end;
      }
    `;
    const dialogStyle = document.createElement("style");
    dialogStyle.textContent = dialogCss;
    document.head.append(dialogStyle);
    if (typeof ctx.onDispose === "function") {
      ctx.onDispose(() => dialogStyle.remove());
    } else if (ctx.lifecycle && typeof ctx.lifecycle.onUnload === "function") {
      ctx.lifecycle.onUnload(() => dialogStyle.remove());
    } else {
      cleanupFns.push(() => dialogStyle.remove());
    }

    if (typeof ctx.ui.floating === "function") {
      doneHandle = ctx.ui.floating({
        id: "number-headings-done",
        title: t(
          "dialog.title",
          "Number Headings - Successfully Completed",
          "标题编号 - 已完成"
        ),
        containerClass: "nh-dialog-card",
        bodyClass: "nh-dialog-body",
        scope: "app",
        defaultVisible: false,
        render: () => renderDoneDialog(),
      });
    }

    // Commands --------------------------------------------------------------

    async function runRemoveNumbering() {
      try {
        if (!hasOpenDocument(ctx)) {
          ctx.ui.notice(
            t(
              "notice.noDocument",
              "Open a Markdown document first.",
              "请先打开一个 Markdown 文档。"
            ),
            { kind: "error" }
          );
          return;
        }
        if (isReadOnlyDocument(ctx)) {
          ctx.ui.notice(
            t(
              "notice.readOnly",
              "This document is read-only; numbering cannot be changed.",
              "本文档为只读，无法修改标题编号。"
            ),
            { kind: "error" }
          );
          return;
        }
        const text = ctx.active.text();
        const headings = ctx.active.headings() || [];
        const doc = indexText(text);
        const changes = planRemoveNumbering(doc, headings);
        if (changes.length > 0) await applyChangesGuarded(changes);
      } catch (error) {
        reportError(ctx, t, error);
      }
    }

    async function runSaveSettingsToFrontMatter() {
      try {
        if (!hasOpenDocument(ctx)) {
          ctx.ui.notice(
            t(
              "notice.noDocument",
              "Open a Markdown document first.",
              "请先打开一个 Markdown 文档。"
            ),
            { kind: "error" }
          );
          return;
        }
        if (isReadOnlyDocument(ctx)) {
          ctx.ui.notice(
            t(
              "notice.readOnly",
              "This document is read-only; numbering cannot be changed.",
              "本文档为只读，无法修改标题编号。"
            ),
            { kind: "error" }
          );
          return;
        }
        const path = getActivePath(ctx);
        if (!path) {
          ctx.ui.notice(
            t(
              "notice.untitled",
              "Save or name the document first.",
              "请先保存或命名文档。"
            ),
            { kind: "error" }
          );
          return;
        }
        const text = ctx.active.text();
        const settings = resolveSettings(text, globalSettings);
        const value = settingsToCompactFrontMatterValue(settings);
        await writeCompactSettings(path, value);
        ctx.ui.notice(
          t(
            "notice.saved",
            "Settings saved to front matter.",
            "设置已保存到 front matter。"
          ),
          { kind: "success" }
        );
        if (settings.auto) scheduleAutoCheck();
      } catch (error) {
        reportError(ctx, t, error);
      }
    }

    const commands = [
      {
        id: "number-headings-with-options",
        name: t(
          "command.numberWithOptions",
          "Number headings (with options)",
          "标题编号（带选项）"
        ),
        run: () => runNumbering(true),
      },
      {
        id: "number-headings",
        name: t(
          "command.number",
          "Number headings",
          "标题编号"
        ),
        run: () => runNumbering(false),
      },
      {
        id: "remove-number-headings",
        name: t(
          "command.remove",
          "Remove numbering",
          "移除编号"
        ),
        run: runRemoveNumbering,
      },
      {
        id: "save-settings-to-front-matter",
        name: t(
          "command.saveSettings",
          "Save settings to front matter",
          "设置保存到 front matter"
        ),
        run: runSaveSettingsToFrontMatter,
      },
    ];

    for (const command of commands) {
      ctx.ui.command(command);
      if (typeof ctx.ui.menu === "function") {
        ctx.ui.menu({
          label: command.name,
          when: "editor",
          run: () => command.run(),
        });
      }
    }

    // Automatic numbering ---------------------------------------------------

    debouncedCheck = ctx.timers.debounce(() => {
      void checkAutoNumbering();
    }, 900);

    ctx.active.onChange((text, change) => {
      try {
        if (applying || !alive) return;
        if (change && (change.source === "api" || change.source === "remote")) {
          return;
        }
        scheduleAutoCheck();
      } catch (error) {
        console.warn("[number-headings] Change handler failed:", error);
      }
    });

    ctx.active.onPathChange(() => {
      try {
        if (!alive) return;
        if (debouncedCheck && typeof debouncedCheck.cancel === "function") {
          debouncedCheck.cancel();
        }
        if (pathTimerId !== null) {
          ctx.timers.clear(pathTimerId);
          pathTimerId = null;
        }
        pathTimerId = ctx.timers.setTimeout(() => {
          pathTimerId = null;
          void checkAutoNumbering();
        }, 200);
      } catch (error) {
        console.warn("[number-headings] Path change handler failed:", error);
      }
    });

    startupTimerId = ctx.timers.setTimeout(() => {
      startupTimerId = null;
      void checkAutoNumbering();
    }, 300);

    cleanupFns.push(() => {
      alive = false;
      try {
        if (debouncedCheck && typeof debouncedCheck.cancel === "function") {
          debouncedCheck.cancel();
        }
      } catch (error) {
        console.warn("[number-headings] Failed to cancel auto debounce:", error);
      }
      try {
        if (pathTimerId !== null) ctx.timers.clear(pathTimerId);
      } catch (error) {
        console.warn("[number-headings] Failed to clear path timer:", error);
      }
      try {
        if (startupTimerId !== null) ctx.timers.clear(startupTimerId);
      } catch (error) {
        console.warn("[number-headings] Failed to clear startup timer:", error);
      }
    });
  },

  deactivate() {
    for (let i = 0; i < cleanupFns.length; i++) {
      try {
        cleanupFns[i]();
      } catch (error) {
        console.warn("[number-headings] Cleanup failed:", error);
      }
    }
    cleanupFns = [];
    doneHandle = null;
    lastResult = null;
  },
};