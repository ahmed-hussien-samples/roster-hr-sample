# Roster HR: HR and attendance (sample project)

A sample business app for a fictional company, by Ahmed Hussien (Cairo). All data is fictional demo data. No real company or client is involved.

Employees (department, position, status), daily attendance (present, late, absent, leave, check-in/out, hours), leave requests with approval (pending, approved, rejected) and payroll lite: base salary + allowances - deductions = net pay, with draft/paid status. Reports with CSV: payroll by month, attendance by month and status, approved leave days by type and month. Roles: admin, HR officer, manager, viewer. **Payroll is visible to admin and HR only**; managers can record attendance and leave. English and Arabic (RTL), light and dark, mobile first.
**Known gaps:** payroll is "lite": deductions are typed in, there is no tax or social-insurance calculation, no overtime rules, no payslip PDF yet. Leave approval is a status change (no balance tracking per employee, no automatic update of attendance or employee status). Attendance is entered by hand (no clock-in device, QR or GPS). Salary is not hidden at field level inside Payroll, access is per screen.

- `web/`: React 18 + Vite + TypeScript + Tailwind, English and Arabic (RTL), light and dark. Deployed on GitHub Pages.
- `api/`: Hono on Cloudflare Workers with Neon Postgres. A generic schema-driven API: tables, validation, roles, computed fields and hooks come from `web/schema.ts` and `web/app.config.ts`.

Each browser gets its own private demo workspace, seeded on first visit. "Reset sample data" (admin) re-seeds it. Demo logins are shown on the sign-in page (password `demo1234`).

Live: https://ahmed-hussien-samples.github.io/roster-hr-sample/

Run: `cd web && npm i && VITE_API_URL=<api url> npm run dev`. API secrets: DATABASE_URL, ADMIN_KEY, SESSION_SECRET. Demo-only password hashing, not for real accounts.

## Image credits
Photo: "Open Plan Office of Editors in Seznam cz.jpg", CC0, https://commons.wikimedia.org/wiki/File:Open_Plan_Office_of_Editors_in_Seznam_cz.jpg (login and dashboard banner).
