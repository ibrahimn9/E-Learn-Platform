/** The kinds of record the audit log covers, as the API names them. */
export const ENTITY_TYPES = [
  { value: "student", label: "Students" },
  { value: "teacher", label: "Teachers" },
  { value: "cohort", label: "Cohorts" },
  { value: "class", label: "Classes" },
  { value: "module", label: "Modules" },
];

/** Every action the API records, with how the log shows it. */
export const ACTIONS = [
  { value: "student.create", label: "Student added" },
  { value: "student.import", label: "Students imported" },
  { value: "student.update", label: "Student edited" },
  { value: "student.delete", label: "Student deleted" },
  { value: "teacher.create", label: "Teacher added" },
  { value: "teacher.import", label: "Teachers imported" },
  { value: "teacher.delete", label: "Teacher deleted" },
  { value: "cohort.create", label: "Cohort created" },
  { value: "cohort.update", label: "Cohort edited" },
  { value: "cohort.delete", label: "Cohort deleted" },
  { value: "class.create", label: "Class added" },
  { value: "class.update", label: "Class edited" },
  { value: "class.delete", label: "Class deleted" },
  { value: "class.students.delete", label: "Class emptied" },
  { value: "module.create", label: "Module created" },
  { value: "module.update", label: "Module edited" },
  { value: "module.delete", label: "Module deleted" },
];

/** The actions on one kind of record, or all of them. */
export const actionsOf = (entityType) =>
  entityType ? ACTIONS.filter((action) => action.value.startsWith(`${entityType}.`)) : ACTIONS;

/** "student.delete" → "Student deleted"; an action this list does not know shows as is. */
export const actionLabel = (action) =>
  ACTIONS.find((known) => known.value === action)?.label ?? action;

/**
 * The query of a page of the log, from the filters on screen. Dates are
 * local days: "to" is inclusive, so it becomes the next day's midnight.
 */
export const auditLogParams = ({ entityType, action, q, from, to }, page) => {
  const params = { page };
  if (entityType) params.entityType = entityType;
  if (action) params.action = action;
  if (q) params.q = q;
  if (from) params.from = new Date(`${from}T00:00`).toISOString();
  if (to) {
    const end = new Date(`${to}T00:00`);
    end.setDate(end.getDate() + 1);
    params.to = end.toISOString();
  }
  return params;
};
