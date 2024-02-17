/** Rows shaped like the API's answers (GET /classes, /cohorts, /users, /modules). */
export const classes = [
  { id: 1, name: "2CS", specialty: "ISI" },
  { id: 2, name: "3CS", specialty: "SIW" },
];

export const cohorts = [
  { id: 1, name: "2CS", specialty: "ISI", groupNumber: 1, teachers: [2] },
  { id: 2, name: "2CS", specialty: "ISI", groupNumber: 2, teachers: [] },
  { id: 3, name: "3CS", specialty: "SIW", groupNumber: 1, teachers: [2, 4] },
];

const student = (id, fullName, cohortId, isVerified = 1) => ({
  id,
  fullName,
  email: `${fullName.toLowerCase().replace(/\W+/g, ".")}@esi-sba.dz`,
  isVerified,
  cohortId,
  role: "student",
});

export const students = [
  student(5, "Lina Haddad", 1),
  student(6, "Amine Kaci", 2, 0),
  student(7, "Sara Mansouri", 3),
];

export const teachers = [
  {
    id: 2,
    fullName: "Demo Teacher",
    email: "teacher@esi-sba.dz",
    isVerified: 1,
    role: "teacher",
    modules: [{ moduleId: 1, moduleName: "Software Engineering", isEditor: true }],
  },
  {
    id: 4,
    fullName: "Invited Teacher",
    email: "invited@esi-sba.dz",
    isVerified: 0,
    role: "teacher",
    modules: [],
  },
];

export const modules = [
  {
    id: 1,
    name: "Software Engineering",
    semester: "S1",
    description: "Requirements and design",
    editorId: 2,
    classIds: [1],
    teachers: [2],
  },
  {
    id: 2,
    name: "Networks",
    semester: "S2",
    description: "TCP/IP",
    editorId: 4,
    classIds: [2],
    teachers: [4],
  },
];

export const editors = [
  { moduleId: 1, id: 2, fullName: "Demo Teacher" },
  { moduleId: 2, id: 4, fullName: "Invited Teacher" },
];
