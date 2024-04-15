import { z } from "zod";
import { RESOURCE_TYPES } from "../constants/resourceTypes";
import { DOCUMENT_ACCEPT, DOCUMENT_MAX_MB, VIDEO_ACCEPT, VIDEO_MAX_MB } from "../constants/uploads";
import {
  email,
  file,
  futureDateTime,
  groupNumber,
  httpUrl,
  idList,
  mark,
  newPassword,
  oneOf,
  optionalText,
  requiredText,
  wholeNumber,
} from "./rules";

/*
 * One schema per form, named after the form. The limits are those of the
 * matching validator in back-end/validators (named in each comment).
 */

// --- authentication (authValidator) ---

export const signInSchema = z.object({
  email,
  // the sign-in form does not apply the policy: old passwords must still work
  password: z.string().min(1, "Password is required").max(128, "Invalid email or password"),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((values) => values.password === values.confirmPassword, {
    message: "The passwords do not match",
    path: ["confirmPassword"],
  });

// --- the signed-in user's own account (authValidator) ---

export const profileSchema = z.object({ fullName: requiredText("Full name", 255) });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "The current password is required"),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "The passwords do not match",
    path: ["confirmPassword"],
  });

export const AVATAR_ACCEPT = ".png,.jpg,.jpeg,.webp";
export const AVATAR_MAX_MB = 2;

export const avatarSchema = z.object({
  avatar: file({ label: "Picture", accept: AVATAR_ACCEPT, maxMb: AVATAR_MAX_MB }),
});

// --- accounts (userValidator) ---

const accountFields = {
  fullName: requiredText("Full name", 255),
  email,
};

// an empty password means "email an invitation"
const optionalPassword = z.union([z.literal(""), newPassword]);

export const teacherAccountSchema = z.object({ ...accountFields, password: optionalPassword });

export const studentAccountSchema = teacherAccountSchema.extend({
  classId: z.number({ invalid_type_error: "Choose the class" }).int().positive(),
  groupNumber,
});

export const editStudentSchema = z.object({ ...accountFields, groupNumber });

// --- modules (moduleValidator) ---

const SEMESTERS = ["S1", "S2"];

const moduleFields = {
  name: requiredText("Module name", 255),
  description: optionalText("Description", 5000),
  editor: z.number({ invalid_type_error: "Choose the editor" }).int().positive(),
  teachers: idList("Choose at least one teacher"),
};

export const addModuleSchema = z.object({
  ...moduleFields,
  semester: oneOf(SEMESTERS, "Choose the semester"),
  classes: idList("Choose at least one class"),
});

export const editModuleSchema = z.object({
  ...moduleFields,
  // a module created before semesters existed may have none yet
  semester: z.union([z.literal(""), oneOf(SEMESTERS, "Choose the semester")]),
});

// --- classes (classValidator) ---

/** The years a class can be in: the second cycle of the school. */
export const CLASS_YEARS = ["2CS", "3CS"];

export const addClassSchema = z.object({
  className: oneOf(CLASS_YEARS, "Choose the year"),
  specialty: requiredText("Specialty", 100),
});

// --- cohorts (cohortValidator) ---

export const addCohortSchema = z.object({
  classId: z.number({ invalid_type_error: "Choose the class" }).int().positive(),
  groupNumber,
  teachers: z.array(z.number().int().positive()),
});

export const editCohortSchema = addCohortSchema.omit({ classId: true });

// --- course content (chapterValidator, documentValidator) ---

export const chapterSchema = z.object({
  title: requiredText("Title", 255),
  description: optionalText("Description", 5000),
});

export const DOCUMENT_TYPES = [
  { value: "COUR", label: "Lecture" },
  { value: "TD", label: "Tutorial (TD)" },
  { value: "TP", label: "Lab (TP)" },
];

export const documentSchema = z.object({
  title: requiredText("Title", 255),
  description: optionalText("Description", 5000),
  type: oneOf(
    DOCUMENT_TYPES.map((type) => type.value),
    "Choose the type"
  ),
  file: file({ accept: DOCUMENT_ACCEPT, maxMb: DOCUMENT_MAX_MB }),
});

// --- quizzes (quizValidator, questionValidator) ---

export const MAX_QUIZ_MINUTES = 600;

export const quizSchema = z.object({
  quizName: requiredText("Name", 255),
  duration: wholeNumber("Duration", 1, MAX_QUIZ_MINUTES),
  endTime: futureDateTime("Deadline"),
  shuffleQuestions: z.boolean(),
  shuffleOptions: z.boolean(),
  reviewAfterDeadline: z.boolean(),
});

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 10;

/** The kinds of question (questionTypes.js on the API), as the forms name them. */
export const QUESTION_TYPES = [
  { value: "multiple", label: "Several right answers" },
  { value: "single", label: "One right answer" },
  { value: "true_false", label: "True or false" },
  { value: "short_answer", label: "Short answer" },
];

export const questionTypeLabel = (type) =>
  QUESTION_TYPES.find((item) => item.value === type)?.label ?? QUESTION_TYPES[0].label;

/*
 * The rules of each type are checked on the question, not on the options
 * array, and reported under their own key: an error on the array itself
 * makes @hookform/resolvers (3.3.x) compact the per-option errors, so the
 * message of option 2 would show under option 1.
 * A true or false question has no option rows: `trueFalseAnswer` holds
 * the right answer. Short answers keep their accepted answers as options.
 */
export const questionSchema = z
  .object({
    questionText: requiredText("Question", 5000),
    type: oneOf(
      QUESTION_TYPES.map((item) => item.value),
      "Choose the type of question"
    ).default("multiple"),
    note: z.coerce
      .number({ invalid_type_error: "Points must be a number" })
      .min(0, "Points must be between 0 and 100")
      .max(100, "Points must be between 0 and 100"),
    options: z.array(z.object({ text: requiredText("Text", 1000), isCorrect: z.boolean() })),
    trueFalseAnswer: z.string().default(""),
  })
  .superRefine((question, ctx) => {
    const problem = (message) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message });
    const correct = question.options.filter((option) => option.isCorrect).length;
    if (question.type === "true_false") {
      if (!["true", "false"].includes(question.trueFalseAnswer)) problem("Choose True or False");
    } else if (question.type === "short_answer") {
      if (question.options.length === 0) problem("Give at least one accepted answer");
    } else if (question.type === "single") {
      if (correct !== 1) problem("Mark the right option");
    } else if (correct === 0) {
      problem("Mark at least one option as correct");
    }
  });

/** What the API expects for a question of the form. */
export const questionPayload = ({ trueFalseAnswer, ...question }) => {
  if (question.type === "true_false") {
    return {
      ...question,
      options: [
        { text: "True", isCorrect: trueFalseAnswer === "true" },
        { text: "False", isCorrect: trueFalseAnswer === "false" },
      ],
    };
  }
  if (question.type === "short_answer") {
    return {
      ...question,
      options: question.options.map(({ text }) => ({ text, isCorrect: true })),
    };
  }
  return question;
};

// --- videos, links, assignments (moocValidator, resourceValidator, assignmentValidator) ---

export const moocSchema = z.object({
  title: requiredText("Title", 255),
  description: requiredText("Description", 5000),
  file: file({ label: "Video", accept: VIDEO_ACCEPT, maxMb: VIDEO_MAX_MB }),
});

export const resourceSchema = z.object({
  description: requiredText("Description", 5000),
  link: httpUrl("Link"),
  type: oneOf(
    RESOURCE_TYPES.map((type) => type.value),
    "Choose a type"
  ),
});

/** What an assignment is marked out of when the teacher leaves it. */
export const DEFAULT_MAX_GRADE = 20;

export const assignmentSchema = z.object({
  name: requiredText("Name", 255),
  description: optionalText("Description", 5000),
  timeEnd: futureDateTime("Deadline"),
  maxGrade: mark("The maximum grade", { min: 0, above: true, max: 1000, optional: true }),
  file: file({ label: "Statement", accept: DOCUMENT_ACCEPT, maxMb: DOCUMENT_MAX_MB }),
});

export const submissionSchema = z.object({
  file: file({ label: "Your work", accept: DOCUMENT_ACCEPT, maxMb: DOCUMENT_MAX_MB }),
});

// --- evaluations (evaluationValidator) ---

/** The labels of the evaluations given before grades existed. */
export const EVALUATIONS = [
  { value: "excellent", label: "Excellent" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "bad", label: "Bad" },
];

/** How an older evaluation reads: its label, or the stored text for a free-text one. */
export const evaluationLabel = (status) =>
  EVALUATIONS.find((evaluation) => evaluation.value === status)?.label ?? status;

/** "15 / 20", or the older evaluation's label, or "" when there is none. */
export const gradeLabel = ({ grade, maxGrade, status } = {}) => {
  if (grade !== null && grade !== undefined) return `${grade} / ${maxGrade ?? DEFAULT_MAX_GRADE}`;
  return status ? evaluationLabel(status) : "";
};

/** A grade between 0 and the assignment's maximum, and optional feedback. */
export const evaluationSchema = (maxGrade = DEFAULT_MAX_GRADE) =>
  z.object({
    grade: mark("The grade", { max: maxGrade, required: "Give a grade" }),
    feedback: optionalText("Feedback", 5000),
  });
