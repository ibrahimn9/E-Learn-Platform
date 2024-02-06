# CSV import samples

Templates for the admin bulk imports of students and teachers.

| File | Endpoint | Columns |
|------|----------|---------|
| `students.csv` | `POST /api/v1/admin/insert-new-students` | `fullName`, `email`, `idClass`, `groupeNumber`, `password` (optional) |
| `teachers.csv` | `POST /api/v1/admin/insert-new-teachers` | `fullName`, `email`, `password` (optional) |

- The first line must be the header. Column order and header case do not matter.
- Leave `password` empty to send the user an invitation email to choose their own.
  A password, when given, must follow the password policy (10+ characters, letters and digits).
- The whole file is validated first. If any row is invalid, nothing is imported and the
  response lists every invalid line with its errors.
- At most 1000 rows per file. The uploaded file is deleted right after processing.
