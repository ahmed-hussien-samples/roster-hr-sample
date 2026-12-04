// ===== RE-SKIN HERE: brand, colours, languages, modules, roles, dashboard, reports =====
import type { AppConfig } from './shared/types.ts';
import { makeTheme } from './shared/theme.ts';

export const config: AppConfig = {
  brand: {
    name: { en: 'Roster HR', ar: 'روستر للموارد البشرية' },
    tagline: { en: 'Employees, attendance, leave, payroll', ar: 'الموظفون والحضور والإجازات والرواتب' },
    logo: import.meta.env.BASE_URL + 'logo.svg',          // light-background logo; /logo-dark.svg is used on dark surfaces
    logoDark: import.meta.env.BASE_URL + 'logo-dark.svg',
    currency: 'EGP',
  },
  theme: (() => { const t = makeTheme({ primary: '#1e3a8a', primaryDark: '#93c5fd', primaryDarkText: '#0b1530' }); t.light.background = '#eceff6'; t.light.muted = '#e2e6f0'; t.light.border = '#d3d9e8'; t.light['muted-foreground'] = '#525b72'; return t; })(),
  languages: { enabled: ['en', 'ar'], default: 'en' },
  modules: { employees: true, attendance: true, leave: true, payroll: true, reports: true },
  roles: [
    { key: 'admin', label: { en: 'Admin', ar: 'مدير النظام' } },
    { key: 'hr', label: { en: 'HR officer', ar: 'مسؤول الموارد البشرية' } },
    { key: 'manager', label: { en: 'Manager', ar: 'مدير قسم' } },
    { key: 'viewer', label: { en: 'Viewer', ar: 'مشاهد' } },
  ],
  sampleBanner: true,
  whatsappTemplate: {
    en: 'Hi {name}, a message from HR.',
    ar: 'مرحباً {name}، رسالة من قسم الموارد البشرية.',
  },
  dashboard: {
    cards: [
      { label: { en: 'Active employees', ar: 'موظفون على رأس العمل' }, entity: 'employees', agg: 'count', where: { field: 'status', in: ['active'] } },
      { label: { en: 'Pending leave requests', ar: 'طلبات إجازة معلقة' }, entity: 'leave', agg: 'count', where: { field: 'status', in: ['pending'] } },
      { label: { en: 'Absent or late records', ar: 'سجلات غياب أو تأخير' }, entity: 'attendance', agg: 'count', where: { field: 'status', in: ['absent', 'late'] } },
      { label: { en: 'Payroll (net, all runs)', ar: 'الرواتب (الصافي)' }, entity: 'payroll', agg: 'sum', field: 'net', format: 'money' },
    ],
    charts: [
      { label: { en: 'Employees by department', ar: 'الموظفون حسب القسم' }, entity: 'employees', groupBy: 'department', agg: 'count' },
      { label: { en: 'Attendance by status', ar: 'الحضور حسب الحالة' }, entity: 'attendance', groupBy: 'status', agg: 'count' },
    ],
  },
  reports: [
    { key: 'payroll-month', label: { en: 'Payroll by month', ar: 'الرواتب شهرياً' }, entity: 'payroll', dateField: 'pay_date', period: 'month', sumFields: ['base', 'allowances', 'deductions', 'net'] },
    { key: 'attendance-month', label: { en: 'Attendance by month and status', ar: 'الحضور شهرياً حسب الحالة' }, entity: 'attendance', dateField: 'date', period: 'month', groupField: 'status', sumFields: ['hours'] },
    { key: 'leave-type', label: { en: 'Leave days by type and month', ar: 'أيام الإجازات حسب النوع والشهر' }, entity: 'leave', dateField: 'from_date', period: 'month', groupField: 'kind', sumFields: ['days'], where: { field: 'status', in: ['approved'] } },
  ],
  nav: [{ page: 'dashboard' }, { entity: 'employees' }, { entity: 'attendance' }, { entity: 'leave' }, { entity: 'payroll' }, { page: 'reports' }, { page: 'users' }],
};
