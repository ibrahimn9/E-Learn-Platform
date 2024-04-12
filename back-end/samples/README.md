# CSV import samples

Templates for the admin bulk imports of students and teachers.

| File | Endpoint | Columns |
|------|----------|---------|
| `students.csv` | `POST /api/v1/students/import` | `fullName`, `email`, `class`, `groupNumber`, `password` (optional) |
| `teachers.csv` | `POST /api/v1/teachers/import` | `fullName`, `email`, `password` (optional) |

- `class` names the class as the app shows it, year and specialty: `2CS/ISI`. Its id
  (`classId`, a number) works too.
- The first line must be the header. Column order and header case do not matter.
  Files made for the old format (`idClass`, `groupeNumber`) are still accepted.
- Leave `password` empty to send the user an invitation email to choose their own.
  A password, when given, must follow the password policy (10+ characters, letters and digits).
- The whole file is validated first. If any row is invalid, nothing is imported and the
  response lists every invalid line with its errors.
- At most 1000 rows per file. The uploaded file is deleted right after processing.
