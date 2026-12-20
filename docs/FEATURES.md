# VISION — Product Features & Requirements

> **VISION** is a lightweight, multi-user academic command centre for managing a semester: attendance, timetable, syllabus, assignments, assessments, deadlines, and events.

## 1. Product Overview

VISION helps a small group of students organise and manage their own academic semesters from one application. Each person creates an account and manages a private workspace. The application supports **a maximum of five registered user accounts in total**.

### Core principles

- **Private per-user workspace:** Each user can access only their own academic data.
- **Semester-aware:** Academic data belongs to a semester owned by a specific user.
- **Automatic where possible:** Timetable, holidays, and class changes drive lecture-count calculations.
- **Easy to correct:** Users can add, cancel, or update classes and attendance records.
- **Clear at a glance:** Attendance risks, deadlines, and academic progress are visible on the dashboard.
- **Reliable records:** Changes to future timetable settings must not silently corrupt historical attendance.
- **Lean and practical:** Prioritise features that support semester management; avoid unnecessary tracking features.

---

## 2. Accounts, Authentication & User Data

### 2.1 Account creation and login

Provide the following account flows:

- Sign up using a name, email address, and password.
- Log in using email and password.
- Log out securely.
- Show clear validation messages for invalid input, duplicate email addresses, and incorrect credentials.
- Provide a password reset flow if supported by the chosen authentication provider.
- Keep a user signed in across page refreshes, using secure session handling.
- Provide a way to delete an account, with a clear warning that its associated data will also be deleted.

### 2.2 Five-account limit

- The application must allow **no more than five registered accounts in total**.
- Enforce the limit on the server/database side, not only by hiding or disabling the sign-up button in the interface.
- Account creation must be atomic: two simultaneous sign-up attempts must not cause the total to exceed five.
- When five accounts already exist, disable new registration and show a clear message that the application has reached its user limit.
- Existing users must still be able to log in.
- Do not confuse the five-account limit with five simultaneous sessions; the limit applies to registered accounts.

### 2.3 User data isolation

Every user's data must be associated with that user's unique account ID. This includes:

- Semesters and semester settings.
- Subjects and credits.
- Timetable entries and generated lectures.
- Holidays and non-teaching days.
- Attendance records and extra lectures.
- Syllabus units, topics, and revision schedules.
- Assignments, tasks, assessments, and marks.
- Calendar events and reminders.
- User preferences and notification settings.

Data access rules:

- A logged-in user can read, create, update, and delete only records belonging to their own account.
- Every database query and server-side operation involving user-owned records must enforce ownership.
- Never rely only on client-side filtering or a user ID supplied by the browser.
- Validate ownership on the server before modifying or deleting a record.
- Users must not be able to access another user's data by changing a URL, record ID, request body, or API call.
- Logging out must prevent access to protected application pages and data until the user signs in again.
- Public sign-up must not expose another user's profile or academic information.

### 2.4 Data storage and security

- Store application data in a persistent database; do not rely on browser local storage as the primary database.
- Use the authentication provider's secure password handling, or a trusted authentication library. Never store plain-text passwords.
- Keep secrets, database credentials, and privileged API keys on the server; never expose them in frontend code.
- Use secure session/token handling and validate authentication on protected server operations.
- Add appropriate database indexes for user ownership and commonly queried records.
- Back up the database regularly where the deployment platform supports it.
- Account deletion should remove or securely anonymise that user's associated records according to the application's data-deletion policy.

---

## 3. Semester Setup

A guided setup flow should collect the information needed to initialise a semester.

### 3.1 Semester details

- Semester name or number.
- Semester start date.
- Semester end date.
- Optional mid-semester and end-semester examination dates.
- Default working days: Monday to Friday.
- Saturday and Sunday are non-working days by default.

A user may create and manage more than one semester in their own account.

### 3.2 Subjects

Allow the user to add all subjects for a semester. Each subject should have:

- Subject name.
- Short code or abbreviation.
- Credits.
- Optional colour for calendar and dashboard identification.
- Minimum required attendance percentage.
- Optional faculty or classroom details.
- Optional syllabus divided into units and topics.

The attendance requirement should be configurable globally and, where needed, overridden for an individual subject.

### 3.3 Weekly timetable

Allow the user to build a recurring weekly timetable:

- Select a day of the week.
- Add one or more class slots.
- Choose the subject for each slot.
- Enter start and end times.
- Optionally enter room or location.
- Support multiple lectures of the same subject on one day.
- Allow timetable entries to be edited or removed.

Use the timetable to generate planned lectures for the semester, excluding weekends and declared holidays.

### 3.4 Holidays and non-teaching days

Allow the user to mark:

- Public holidays.
- College holidays.
- Personal or department-specific non-teaching days.
- One-off days when regular classes will not take place.

A holiday should remove relevant scheduled lectures from the planned future lecture count. It must not erase attendance records for lectures that have already happened.

---

## 4. Attendance Management

Attendance is one of VISION's primary modules.

### 4.1 Lecture generation and totals

Use the weekly timetable, semester dates, weekends, and holidays to calculate planned lectures for each subject.

Show, for each subject:

- Total lectures held.
- Lectures attended.
- Lectures missed.
- Current attendance percentage.
- Minimum required attendance percentage.
- Remaining planned lectures.
- Maximum additional lectures that can be missed while still meeting the required percentage, where mathematically possible.

Also provide an overall semester attendance summary. If subjects have different attendance requirements, make the subject-level status clear rather than relying only on one overall percentage.

### 4.2 Mark attendance for each lecture

For each scheduled lecture, allow the user to mark:

- **Present**
- **Absent**
- **Cancelled / not held**
- **Pending / not yet recorded**

Attendance must be recorded per lecture, not merely per day. If a subject has two lectures on the same day, each must be independently markable.

Provide quick actions to mark attendance from the daily timetable or a subject page.

### 4.3 Add an extra lecture

Allow the user to add an unscheduled lecture for any subject on any date:

- Select subject and date.
- Enter time (optional).
- Optionally add a note.
- Mark it present, absent, or pending.

An extra lecture must be included in the subject's lecture totals and attendance calculations.

### 4.4 Mark a day off or cancel a class

Allow the user to:

- Mark an entire day as a holiday/non-teaching day.
- Cancel an individual scheduled lecture.
- Record that a lecture was not held.

Cancelling a lecture should exclude it from lectures held and attendance percentage calculations. The app must distinguish a cancelled class from an absence.

### 4.5 Attendance calculations

Calculate current attendance as:

`Attendance % = (Lectures attended / Lectures held) × 100`

Cancelled or not-held lectures should not count as held lectures. Pending future lectures should not be included in the current attendance percentage.

For a required attendance fraction `r`, current attended lectures `A`, and total lectures held so far `H`, calculate the maximum number of additional absences that can be taken over the remaining planned lectures while still meeting the requirement. Clearly explain when no further absence is safe.

Also show:

- The number of additional lectures that must be attended to recover to the required percentage, if currently below it.
- A projected end-of-semester attendance percentage based on the remaining timetable.
- A warning if the user cannot reach the required percentage even by attending every remaining planned lecture.

Calculations must update whenever attendance, extra lectures, cancellations, holidays, or the future timetable changes.

### 4.6 Attendance alerts

- Warn when attendance approaches the minimum threshold.
- Highlight subjects already below the threshold.
- Show a clear status such as **Safe**, **At Risk**, or **Below Requirement**.
- Make alert thresholds configurable.

---

## 5. Syllabus & Academic Progress

### 5.1 Subject syllabus

Allow the user to enter a syllabus for each subject:

- Organise content into units/modules.
- Add topics and subtopics under each unit.
- Add optional notes, links, or references.
- Edit or reorder units and topics.

### 5.2 Syllabus completion

For each topic, allow statuses such as:

- Not started.
- In progress.
- Completed.
- Needs revision.

Show:

- Completion percentage per unit.
- Overall syllabus completion percentage per subject.
- A semester-wide syllabus progress summary.

### 5.3 Revision tracking

Allow completed topics to be marked for revision and let the user schedule revision sessions. Show upcoming revisions on the home dashboard and calendar.

---

## 6. Assignments, Tasks & Assessments

### 6.1 Assignment deadlines

Allow the user to create an assignment for a subject with:

- Title.
- Subject.
- Description or instructions.
- Due date and optional due time.
- Priority.
- Status: Not started, In progress, Submitted, or Completed.
- Optional attachment or reference link.

Display upcoming and overdue assignments clearly.

### 6.2 General task management

Allow tasks that are not necessarily assignments:

- Task title and details.
- Due date.
- Priority.
- Completion status.

Tasks should be filterable by subject, date, priority, and status.

### 6.3 Marks and assessment tracker

Allow marks to be recorded for:

- Quizzes.
- Assignments.
- Mid-semester examinations.
- Practical/lab work.
- End-semester examinations.
- Other custom assessment types.

For each assessment, store the maximum marks and marks obtained. Show totals and averages where meaningful. If the grading or weightage scheme is configured, calculate a projected subject score or grade; do not assume a grading formula when one has not been entered.

---

## 7. Calendar & Events

Provide a calendar with month, week, and agenda views.

### Calendar items

Show:

- Timetable lectures.
- Assignment deadlines.
- Exams and practicals.
- Scheduled revision sessions.
- Custom events.
- Holidays and non-teaching days.

### Custom events

Allow the user to add an event to any date with:

- Event title.
- Date and optional start/end time.
- Description.
- Optional category or colour.
- Optional reminder.

Allow events to be edited, deleted, and marked complete where appropriate.

### Calendar interactions

- Selecting a date should show that day's lectures, tasks, deadlines, and events.
- Clicking a lecture should open its attendance record.
- Clicking an assignment should open its details.
- Provide filters to show or hide categories.

---

## 8. Home Dashboard

The home dashboard should be the main overview of the user's active semester.

### Suggested dashboard sections

- Today's timetable.
- Quick attendance actions for today's lectures.
- Overall attendance snapshot.
- Subjects at risk of falling below the attendance requirement.
- Upcoming assignment deadlines.
- Upcoming exams and custom events.
- Syllabus completion by subject.
- Pending and overdue tasks.
- Semester progress or countdown.
- Upcoming revision sessions.

Prioritise urgent information. Keep the dashboard readable rather than displaying every available metric at once.

---

## 9. Analytics & Reports

### 9.1 Attendance analytics

- Subject-wise attendance percentages.
- Attendance trends over time.
- Calendar heatmap showing attendance activity.
- Attended, missed, and cancelled lecture counts.
- End-of-semester attendance projection.

### 9.2 Academic analytics

- Syllabus completion by subject.
- Assignment completion rate.
- Assessment marks and performance trends.
- Identification of subjects that may need more attention.

### 9.3 Weekly summary

Provide a weekly overview containing:

- Lectures scheduled, attended, missed, and cancelled.
- Topics completed.
- Assignments completed and upcoming.
- Tasks still pending.

### 9.4 Semester report

Provide a semester summary containing attendance, syllabus progress, assignments, and assessment results. Allow the report to be exported as a PDF.

---

## 10. Notifications & Reminders

Provide optional reminders for:

- Assignment deadlines.
- Exams and practicals.
- Custom calendar events.
- Planned revision sessions.
- Attendance approaching or falling below the required threshold.

The user should be able to configure reminder timing and disable notification categories. Notifications and preferences must be scoped to the relevant user account.

---

## 11. Settings, Data & Quality of Life

- Dark mode and light mode.
- Responsive layout for desktop, tablet, and mobile.
- Subject colours used consistently across the app.
- Search and filters for subjects, tasks, and events.
- Quick actions for common operations.
- Export semester data and reports.
- Backup and restore user-owned data.
- Confirm destructive actions such as deleting a subject or semester.
- Account settings: view basic profile details, log out, and delete account.
- Keep historical attendance records intact when future timetable settings change.

---

## 12. Important Data & Calculation Rules

These rules are important for trustworthy attendance figures and secure multi-user operation.

1. **User ownership is mandatory.** Every user-owned record must be associated with a valid user ID. All reads and writes must enforce ownership on the server/database side.
2. **Users are isolated.** A user must never be able to read or modify another user's records, even if they know or guess a record ID.
3. **Five accounts maximum.** Registration must be securely capped at five total accounts, with the limit enforced atomically outside the client.
4. **Historical records are authoritative.** Once a lecture has taken place and attendance has been recorded, changing the recurring timetable must not silently rewrite that record.
5. **Future lectures can be regenerated.** Changes to the timetable, semester dates, or holidays should update future planned lectures.
6. **Extra lectures are separate records.** They must be counted in the relevant subject's totals even if they do not match the recurring timetable.
7. **Cancelled is not absent.** A cancelled/not-held lecture is excluded from lectures held.
8. **Pending is not present or absent.** Pending future lectures are excluded from current attendance calculations.
9. **No weekend classes by default.** Saturday and Sunday are excluded unless the user explicitly adds a special lecture.
10. **Holidays override recurring classes.** A declared holiday removes scheduled future lectures for that date, while preserving any historical record that has already been confirmed.
11. **Avoid duplicate lectures.** Prevent accidental duplicate scheduled or extra lecture entries, while still allowing two legitimate lectures of the same subject on one day.
12. **Recalculate immediately.** Attendance totals, percentages, safe-absence calculations, and projections should refresh after relevant changes.
13. **Show the basis of projections.** Make clear how many future lectures are being assumed in an end-of-semester prediction.
14. **Persistent storage.** Academic data must be stored in the database and remain available after logout, browser refresh, or a different device login.
15. **Secure authentication.** Never store plain-text passwords or expose privileged secrets in client-side code.

---

## 13. Suggested Main Navigation

1. **Home** — Daily overview and important alerts.
2. **Attendance** — Subject-wise attendance, lecture history, and safe-absence calculator.
3. **Academics** — Subjects, syllabus, revision, and marks.
4. **Calendar** — Timetable, deadlines, exams, holidays, and events.
5. **Tasks** — Assignments and general to-dos.
6. **Analytics** — Trends, summaries, and semester reports.
7. **Settings** — Semester setup, account settings, preferences, backup, and export.

Unauthenticated users should see the login and account-creation screens rather than the private application dashboard.

---

## 14. Suggested Development Priorities

Build VISION in stages so that authentication, data isolation, and attendance correctness are dependable before secondary features are added.

### Phase 1 — Foundation and secure multi-user setup

- Project setup and database connection.
- Account creation, login, logout, and session handling.
- Enforce the maximum of five registered accounts.
- User ownership and database access isolation.
- Protected application routes and server-side authorisation.
- Semester setup.
- Subject and credit entry.

### Phase 2 — Core timetable and attendance

- Weekly timetable.
- Holiday management.
- Automatic planned lecture generation.
- Per-lecture attendance.
- Extra lectures and class cancellations.
- Attendance percentage and safe-absence calculation.
- Attendance alerts.

### Phase 3 — Academic organisation

- Subject syllabus and topic completion.
- Assignment and task management.
- Calendar with custom events.
- Home dashboard.
- Revision scheduling and basic reminders.

### Phase 4 — Reporting and polish

- Marks and assessment tracker.
- Attendance and academic analytics.
- Weekly summaries and PDF semester report.
- Mobile-responsive interface.
- Dark mode.
- Backup, restore, and data export.
- Usability refinements.

---

## 15. Product Success Criteria

The first dependable release should let up to five people:

- Create individual accounts, log in, and log out.
- Maintain separate, private academic workspaces.
- Set up semesters, subjects, credits, and weekly timetables.
- Enter holidays and automatically calculate planned lectures.
- Mark each lecture present, absent, or cancelled.
- Add extra lectures and include them in attendance calculations.
- See current attendance and how many more lectures can safely be missed.
- Track subject syllabi and assignment deadlines.
- View lectures, deadlines, and custom events in one calendar.
- See important academic information on a home dashboard.
- Export or back up their own semester data.
- Access their own saved data after logging in from another device.

**The priority is correctness, privacy, and speed of use.** Secure account separation and reliable attendance calculations must work before advanced analytics or visual polish are added.
