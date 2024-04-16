# Administrator guide

What an administrator does on E-Learn: set up the year (classes, cohorts
and modules), create the accounts of teachers and students, and keep an eye
on the platform. The [user manual](../Manual.md) explains signing in, the
menu and the profile.

The year is set up in this order, because each step uses the previous one:

1. the **classes** (a year and a specialty, such as 2CS/ISI) and their
   **cohorts**, the groups students belong to;
2. the **teacher** accounts;
3. the **student** accounts, each in a cohort;
4. the **modules**, given to classes and taught by teachers.

## The dashboard

The **Dashboard** counts the accounts, with those not activated yet (the
person has not opened their invitation), the students of each class and
everything teachers published. **Activity of the last weeks** draws the
quizzes taken and the work handed in, week by week.

![The admin dashboard](../images/guide/admin-dashboard.png)

## Classes and cohorts

**Cohorts** lists the groups of every class with their teachers.

- **Add class**: the year (2CS or 3CS) and the specialty.
- **Add cohort**: the class, the group number and the teachers of the
  group. A new cohort follows the modules already given to its class.

The pencil changes a cohort's number and teachers, the bin deletes it: its
students stay, without a group, until you move them.

![The cohorts of the year](../images/guide/admin-cohorts.png)

![Adding a class](../images/guide/admin-add-class.png)

## Accounts

**Teachers** and **Students** list the accounts, with filters and a search
box. Accounts are created two ways:

- **Add teacher** or **Add student**: the full name, the email address and,
  for a student, the class and group. Leave the password empty: the person
  gets an email to choose their own, valid 72 hours. With a password you
  type, you give it to them yourself; their first sign-in sends them a link
  to confirm their email address.
- **Import CSV file**: many accounts at once, from a spreadsheet saved as
  CSV with a header line. Nothing is imported when a line is wrong: the
  message lists every wrong line, to fix and import again.

  | Accounts | Columns                                                                                |
  | -------- | -------------------------------------------------------------------------------------- |
  | Students | `fullName`, `email`, `class` (such as `2CS/ISI`), `groupNumber`, `password` (optional) |
  | Teachers | `fullName`, `email`, `password` (optional)                                             |

  Templates are in [`back-end/samples`](../../back-end/samples).

![The student accounts](../images/guide/admin-students.png)

The pencil of a student changes their name or email, or moves them to
another group or class. The bin deletes an account: a deleted student's
answers, results and work go with it; a deleted teacher's modules, quizzes
and assignments stay.

## Modules

**Modules** lists the modules with their classes, editor and teachers.
**Add module** asks for:

- the name, a description and the semester;
- the classes that take it: every cohort of those classes follows it;
- the editor, the teacher in charge, and the other teachers.

The editor and the teachers manage the module's content; its students are
those of the cohorts of its classes. The pencil changes these choices; the
bin deletes the module with everything published in it.

![Adding a module](../images/guide/admin-add-module.png)

## The activity log

**Activity log** records every account, cohort, class and module an
administrator created, changed or deleted: when, who, and what changed.
Filter it by kind of record, action and dates, or search the text. Entries
stay even when the record or the administrator is deleted.

![The activity log](../images/guide/admin-activity-log.png)
