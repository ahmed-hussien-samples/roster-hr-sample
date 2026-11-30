# Roster HR: HR and attendance

Employees (department, position, status), daily attendance (present, late, absent, leave, check-in/out, hours), leave requests with approval (pending, approved, rejected) and payroll lite: base salary + allowances - deductions = net pay, with draft/paid status. Reports with CSV: payroll by month, attendance by month and status, approved leave days by type and month. Roles: admin, HR officer, manager, viewer. **Payroll is visible to admin and HR only**; managers can record attendance and leave. English and Arabic (RTL), light and dark, mobile first.

**Known gaps:** payroll is "lite": deductions are typed in, there is no tax or social-insurance calculation, no overtime rules, no payslip PDF yet. Leave approval is a status change (no balance tracking per employee, no automatic update of attendance or employee status). Attendance is entered by hand (no clock-in device, QR or GPS). Salary is not hidden at field level inside Payroll, access is per screen. The Postgres adapter was not run against a live Postgres in this build.

## Run it locally
```
npm install
npm run build
npm start            # http://localhost:8787  (API + app together)
# dev mode: npm run dev
npm test             # API, roles and computed-field tests
```
First start creates `data.db` (SQLite, no setup) and loads sample data. Demo logins are shown on the sign-in page (password `demo1234`).

## Re-skin for a client (one file: `app.config.ts`)
| Switch | Where | What it does |
|---|---|---|
| Name, tagline, currency | `brand` | Product name (EN/AR), tagline, currency code |
| Logo | `brand.logo`, `brand.logoDark` + files in `public/` | Replace `public/logo.svg`, `public/logo-dark.svg`, `public/favicon.svg` |
| Colours | `theme: makeTheme({ primary, primaryDark })` | Solid colours for light and dark. Neutrals live in `shared/theme.ts` |
| Language | `languages.enabled` / `default` | `['en']`, `['ar']` or both. Arabic switches the whole UI to RTL |
| Modules | `modules` | Set a module to `false` to hide it and block its API |
| Roles | `roles` + each entity's `roles` in `schema.ts` | Who can read, write, delete |
| Sample banner | `sampleBanner` | Honest "sample data" banner. Shown only while the database holds sample data |
| Dashboard and reports | `dashboard`, `reports` | Cards, charts, report tables (CSV export) |
| Fields and screens | `schema.ts` | Add or rename fields, statuses and their colours |

## Real data (no sample data)
Start with `SAMPLE_DATA=off ADMIN_EMAIL=you@client.com ADMIN_PASSWORD=<long password> AUTH_SECRET=<random string> npm start`. This skips the sample records and creates one admin.

## Free hosting
- **Render / Railway / Fly free tiers (one Node service):** build command `npm install && npm run build`, start command `npm start`. Set `AUTH_SECRET`.
- **Database:** SQLite file works on a host with a persistent disk. On free tiers with an ephemeral disk, set `DATABASE_URL` to a free Postgres (Neon or Supabase) and run `npm install pg`; the code switches automatically (see `server/db.ts`).
- Nothing in this package is published anywhere. This is source only.
