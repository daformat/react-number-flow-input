import type { MaybeUndefined } from "./maybe.js";

export const cleanText = (
  text: string,
  autoAddLeadingZero: boolean,
): { cleanedText: string; leadingZerosRemoved: number } => {
  let cleanedText = text.replace(/[^\d.-]/g, "");
  let leadingZerosRemoved = 0;

  const minusCount = (cleanedText.match(/-/g) || []).length;
  if (minusCount > 1) {
    cleanedText = cleanedText.replace(/-/g, (match, offset) =>
      offset === 0 ? match : "",
    );
  }
  if (cleanedText.includes("-") && !cleanedText.startsWith("-")) {
    cleanedText = cleanedText.replace(/-/g, "");
  }

  const dotCount = (cleanedText.match(/\./g) || []).length;
  if (dotCount > 1) {
    const firstDotIndex = cleanedText.indexOf(".");
    cleanedText =
      cleanedText.slice(0, firstDotIndex + 1) +
      cleanedText.slice(firstDotIndex + 1).replace(/\./g, "");
  }

  if (
    cleanedText.length > 1 &&
    cleanedText[0] === "0" &&
    cleanedText[1] !== "."
  ) {
    const match = cleanedText.match(/^0+/);
    leadingZerosRemoved = match ? match[0].length - 1 : 0;
    cleanedText = cleanedText.replace(/^0+/, "");
    if (
      cleanedText === "" ||
      cleanedText.startsWith(".") ||
      cleanedText.startsWith("-")
    ) {
      cleanedText = "0" + cleanedText;
      leadingZerosRemoved = 0;
    }
  }

  if (cleanedText.startsWith("-") && cleanedText.length > 2) {
    const afterMinus = cleanedText.slice(1);
    if (afterMinus[0] === "0" && afterMinus[1] !== ".") {
      const cleaned = afterMinus.replace(/^0+/, "");
      cleanedText =
        "-" +
        (cleaned === "" || cleaned.startsWith(".") ? "0" + cleaned : cleaned);
    }
  }

  if (autoAddLeadingZero) {
    if (cleanedText.startsWith(".")) {
      cleanedText = "0" + cleanedText;
    } else if (cleanedText.startsWith("-.")) {
      cleanedText = "-0" + cleanedText.slice(1);
    }
  }

  return { cleanedText, leadingZerosRemoved };
};

/**
 * Whether `char` is accepted as a decimal separator when typing or
 * pasting. Both `.` and `,` are always accepted regardless of locale,
 * plus the locale's own decimal character when it's something else
 * (e.g. "٫" in ar-EG). Whatever the user typed, the value is stored
 * internally with `.` as the decimal.
 */
export const isDecimalInputCharacter = (
  char: string,
  localeDecimal: string,
): boolean => char === "." || char === "," || char === localeDecimal;

/**
 * Normalize the separators of pasted `text` to the internal `.` decimal
 * (see `isDecimalInputCharacter`), before validation:
 *
 * - a single separator is the decimal ("1,5" → "1.5");
 * - the same separator repeated is grouping and gets dropped
 *   ("1,234,567" → "1234567");
 * - mixed separators make the last one the decimal and drop the earlier
 *   group ones ("1,234.24" and "1.234,24" → "1234.24").
 */
export const normalizeDecimalInput = (
  text: string,
  localeDecimal: string,
): string => {
  const chars = Array.from(text);
  const isSeparator = (char: string) =>
    isDecimalInputCharacter(char, localeDecimal);

  let lastSeparatorIndex = -1;
  let separatorCount = 0;
  const separatorKinds = new Set<string>();
  chars.forEach((char, index) => {
    if (isSeparator(char)) {
      lastSeparatorIndex = index;
      separatorCount++;
      separatorKinds.add(char);
    }
  });
  const decimalIndex =
    separatorCount === 1 || separatorKinds.size > 1 ? lastSeparatorIndex : -1;

  return chars
    .map((char, index) => {
      if (!isSeparator(char)) {
        return char;
      }
      return index === decimalIndex ? "." : "";
    })
    .join("");
};

export const parseNumberValue = (
  cleanedText: string,
): MaybeUndefined<number> => {
  if (
    cleanedText === "" ||
    cleanedText === "-" ||
    cleanedText === "." ||
    cleanedText === "-."
  ) {
    return undefined;
  }
  const parsed = parseFloat(cleanedText);
  return isNaN(parsed) ? undefined : parsed;
};

/**
 * Normalize a `value` / `defaultValue` prop into the component's canonical
 * raw-string form (matches /^-?\d*\.?\d*$/).
 *
 * - `undefined` / `null` → `undefined` (treated as "no value").
 * - Numbers → `value.toString()` if finite, `undefined` otherwise
 *   (rejects `NaN`, `Infinity`, `-Infinity`).
 * - Strings → run through the same `cleanText` pipeline used for user
 *   input so the result is guaranteed to be a valid raw representation.
 *   Non-numeric strings collapse to `""` (no value).
 *
 * The returned string never contains a locale decimal separator — it
 * always uses `.` as the decimal, matching the rest of the component's
 * internal pipeline.
 */
export const sanitizeValueProp = (
  value: number | string | null | undefined,
  autoAddLeadingZero: boolean,
): string | undefined => {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value.toString() : undefined;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const { cleanedText } = cleanText(value, autoAddLeadingZero);
  return cleanedText;
};
