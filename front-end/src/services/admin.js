import http from "./http";

const baseUrl = "/admin";

const insertOneTeacher = async (body) => {
  return http.post(`${baseUrl}/insert-new-teacher`, body);
};

const insertTeachers = async (formData) => {
  return http.post(`${baseUrl}/insert-new-teachers`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    });
};

const deleteTeacherById = async (id) => {
  return http.delete(`${baseUrl}/delete-teacher/${id}`, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    });
};

const getTeachersModules = async (id) => {
  return http.get(`${baseUrl}/teacher-modules?id=${id}`);
};

const insertOneStudent = async (body) => {
  return http.post(`${baseUrl}/insert-new-student`, body);
};

const insertStudents = async (formData) => {
  return http.post(`${baseUrl}/insert-new-students`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    });
};

const deleteStudentById = async (id) => {
  return http.delete(`${baseUrl}/delete-student/${id}`);
};

const editStudent = async(id, body) => {
  return http.put(`${baseUrl}/update-student/${id}`, body);
}


export default {
  insertOneTeacher,
  insertTeachers,
  deleteTeacherById,
  getTeachersModules,
  insertOneStudent,
  insertStudents,
  deleteStudentById,
  editStudent
};
