import { z } from "zod";

/*
 * Field rules shared by the form schemas. Each mirrors a rule of the API's
 * validators (back-end/validators), with the same limits and close wording,
 * so a form says what is wrong before the request is sent. The API still
 * checks everything: these rules only spare a round trip.
 */

/** Trimmed text that must not be empty (express-validator `requiredText`). */
export const requiredText = (label, max) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

/** Trimmed text that may be empty (`optionalText`). */
export const optionalText = (label, max) =>
  z.string().trim().max(max, `${label} must be at most ${max} characters`);

export const email = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(255, "Email is too long")
  .email("Invalid email format");

export const PASSWORD_MIN_LENGTH = 10;

/**
 * The password policy of back-end/utils/passwordPolicy.js. The list of
 * breached passwords stays on the server, which reports it on submit.
 */
export const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`)
  .refine(
    (value) => /[a-zA-Z]/.test(value) && /\d/.test(value),
    "Password must contain at least one letter and one digit"
  );

/** A whole number from a text or number input, between min and max. */
export const wholeNumber = (label, min, max) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be between ${min} and ${max}`)
    .max(max, `${label} must be between ${min} and ${max}`);

export const groupNumber = wholeNumber("Group number", 1, 99);

/**
 * A mark from a number input, from `min` (excluded when `above`) to `max`,
 * with at most two decimals; an empty input is `undefined`, refused unless
 * `optional` (with the `required` message).
 */
export const mark = (label, { min = 0, max, above = false, optional = false, required }) => {
  const number = z
    .number({
      required_error: required ?? `${label} is required`,
      invalid_type_error: `${label} must be a number`,
    })
    .refine((value) => (above ? value > min : value >= min), {
      message: above ? `${label} must be above ${min}` : `${label} must be ${min} or more`,
    })
    .refine((value) => value <= max, { message: `${label} must be at most ${max}` })
    .refine((value) => Number.isInteger(Math.round(value * 1e6) / 1e4), {
      message: `${label} has at most two decimals`,
    });
  return z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    optional ? number.optional() : number
  );
};

/** A choice from a select: its value must be one of `values`. */
export const oneOf = (values, message) =>
  z.string().refine((value) => values.includes(value), { message });

/** An http(s) link (`httpUrl`): javascript: and data: links are refused. */
export const httpUrl = (label, max = 1000) =>
  requiredText(label, max).refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "The link must start with http:// or https://");

/** A `datetime-local` value later than now. */
export const futureDateTime = (label) =>
  z
    .string()
    .min(1, `${label} is required`)
    .refine((value) => !Number.isNaN(new Date(value).getTime()), `${label} must be a valid date`)
    .refine((value) => new Date(value) > new Date(), `${label} must be in the future`);

/** A non-empty list of ids picked in a SelectMenu. */
export const idList = (message) => z.array(z.number().int().positive()).min(1, message);

const extensionOf = (name) => name.slice(name.lastIndexOf(".")).toLowerCase();

/**
 * One file from a FileField (a FileList), with an extension from `accept`
 * (the same comma-separated list as the input) and at most `maxMb` megabytes.
 * The checks stop at the first problem: there is no type to check without a file.
 */
export const file = ({ label = "File", accept, maxMb } = {}) =>
  z.any().transform((value, ctx) => {
    const fail = (message) => {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message });
      return z.NEVER;
    };
    const picked = value instanceof FileList ? value[0] : value;
    if (!(picked instanceof File)) return fail(`${label} is required`);
    if (accept && !accept.split(",").includes(extensionOf(picked.name))) {
      return fail(`${label}: this type of file is not accepted`);
    }
    if (maxMb && picked.size > maxMb * 1024 * 1024) {
      return fail(`${label} must be at most ${maxMb} MB`);
    }
    return picked;
  });
