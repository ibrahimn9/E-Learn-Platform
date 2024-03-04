/*
 * Validation messages are written in English by the form rules
 * (src/forms/rules.js), often around a field label: "Full name is
 * required". They are translated where they are shown: a sentence in the
 * catalogue directly, a built one through its template, with the label
 * translated too.
 */

/**
 * [pattern, template, names of the captured values]; the first capture is the label.
 * @type {[RegExp, string, string[]][]}
 */
const TEMPLATES = [
  [/^(.+) is required$/, "{{label}} is required", ["label"]],
  [
    /^(.+) must be at most (\d+) characters$/,
    "{{label}} must be at most {{max}} characters",
    ["label", "max"],
  ],
  [/^(.+) must be at most (\d+) MB$/, "{{label}} must be at most {{max}} MB", ["label", "max"]],
  [/^(.+) must be at most ([\d.]+)$/, "{{label}} must be at most {{max}}", ["label", "max"]],
  [/^(.+) must be a number$/, "{{label}} must be a number", ["label"]],
  [/^(.+) must be a whole number$/, "{{label}} must be a whole number", ["label"]],
  [
    /^(.+) must be between ([\d.]+) and ([\d.]+)$/,
    "{{label}} must be between {{min}} and {{max}}",
    ["label", "min", "max"],
  ],
  [/^(.+) must be above ([\d.]+)$/, "{{label}} must be above {{min}}", ["label", "min"]],
  [/^(.+) must be ([\d.]+) or more$/, "{{label}} must be {{min}} or more", ["label", "min"]],
  [/^(.+) has at most two decimals$/, "{{label}} has at most two decimals", ["label"]],
  [/^(.+) must be a valid date$/, "{{label}} must be a valid date", ["label"]],
  [/^(.+) must be in the future$/, "{{label}} must be in the future", ["label"]],
  [
    /^(.+): this type of file is not accepted$/,
    "{{label}}: this type of file is not accepted",
    ["label"],
  ],
];

/**
 * A validation message in the current language.
 * @param {(key: string, values?: object) => string} t
 * @param {string | undefined} message
 */
export const translateMessage = (t, message) => {
  if (!message) return message;
  const direct = t(message);
  if (direct !== message) return direct;
  for (const [pattern, template, names] of TEMPLATES) {
    const match = message.match(pattern);
    if (!match) continue;
    const values = Object.fromEntries(names.map((name, index) => [name, match[index + 1]]));
    return t(template, { ...values, label: t(values.label) });
  }
  return message;
};
