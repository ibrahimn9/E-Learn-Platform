import http from "./http";

// Account management (admin): students and teachers
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

const insertOneTeacher = (body) => http.post("/teachers", body);

/** CSV import: columns fullName, email, password (optional). */
const insertTeachers = (formData) => http.post("/teachers/import", formData, multipart);

const deleteTeacherById = (id) => http.delete(`/teachers/${id}`);

const getTeachersModules = (id) => http.get(`/teachers/${id}/modules`);

const insertOneStudent = (body) => http.post("/students", body);

/** CSV import: columns fullName, email, idClass, groupeNumber, password (optional). */
const insertStudents = (formData) => http.post("/students/import", formData, multipart);

const deleteStudentById = (id) => http.delete(`/students/${id}`);

/** Partial update: only the fields sent change. */
const editStudent = (id, body) => http.patch(`/students/${id}`, body);

export default {
  insertOneTeacher,
  insertTeachers,
  deleteTeacherById,
  getTeachersModules,
  insertOneStudent,
  insertStudents,
  deleteStudentById,
  editStudent,
};
