# Roster HR: HR and attendance

Employees (department, position, status), daily attendance (present, late, absent, leave, check-in/out, hours), leave requests with approval (pending, approved, rejected) and payroll lite: base salary + allowances - deductions = net pay, with draft/paid status. Reports with CSV: payroll by month, attendance by month and status, approved leave days by type and month. Roles: admin, HR officer, manager, viewer. **Payroll is visible to admin and HR only**; managers can record attendance and leave. English and Arabic (RTL), light and dark, mobile first.

**Known gaps:** payroll is "lite": deductions are typed in, there is no tax or social-insurance calculation, no overtime rules, no payslip PDF yet. Leave approval is a status change (no balance tracking per employee, no automatic update of attendance or employee status). Attendance is entered by hand (no clock-in device, QR or GPS). Salary is not hidden at field level inside Payroll, access is per screen. The Postgres adapter was not run against a live Postgres in this build.

