import type { Entity } from './shared/types.ts';
const STAFF = ['admin', 'hr', 'manager', 'viewer'];
const HR = ['admin', 'hr'];
export const entities: Entity[] = [
  {
    key: 'employees', module: 'employees', icon: 'Users', label: { singular: { en: 'Employee', ar: 'موظف' }, plural: { en: 'Employees', ar: 'الموظفون' } },
    titleField: 'name', statusField: 'status', roles: { read: STAFF, write: HR, delete: ['admin'] },
    fields: [
      { key: 'name', type: 'text', required: true, list: true, label: { en: 'Name', ar: 'الاسم' } },
      { key: 'position', type: 'text', list: true, label: { en: 'Position', ar: 'المسمى الوظيفي' } },
      { key: 'department', type: 'select', required: true, list: true, default: 'ops', label: { en: 'Department', ar: 'القسم' }, options: [
        { value: 'ops', label: { en: 'Operations', ar: 'العمليات' } }, { value: 'sales', label: { en: 'Sales', ar: 'المبيعات' } }, { value: 'finance', label: { en: 'Finance', ar: 'المالية' } },
        { value: 'tech', label: { en: 'Technology', ar: 'التقنية' } }, { value: 'support', label: { en: 'Support', ar: 'الدعم' } }] },
      { key: 'phone', type: 'phone', list: true, label: { en: 'Phone (with country code)', ar: 'الهاتف (مع رمز الدولة)' } },
      { key: 'email', type: 'email', label: { en: 'Email', ar: 'البريد الإلكتروني' } },
      { key: 'hire_date', type: 'date', list: true, label: { en: 'Hire date', ar: 'تاريخ التعيين' } },
      { key: 'status', type: 'select', required: true, list: true, default: 'active', label: { en: 'Status', ar: 'الحالة' }, options: [
        { value: 'active', label: { en: 'Active', ar: 'على رأس العمل' }, tone: 'green' }, { value: 'on_leave', label: { en: 'On leave', ar: 'في إجازة' }, tone: 'amber' }, { value: 'left', label: { en: 'Left', ar: 'ترك العمل' }, tone: 'gray' }] },
    ],
  },
  {
    key: 'attendance', module: 'attendance', icon: 'UserCheck', label: { singular: { en: 'Attendance record', ar: 'سجل حضور' }, plural: { en: 'Attendance', ar: 'الحضور' } },
    titleField: 'date', statusField: 'status', roles: { read: STAFF, write: ['admin', 'hr', 'manager'], delete: HR }, sort: { field: 'date', dir: 'desc' },
    fields: [
      { key: 'employee_id', type: 'ref', ref: 'employees', required: true, list: true, label: { en: 'Employee', ar: 'الموظف' } },
      { key: 'date', type: 'date', required: true, list: true, label: { en: 'Date', ar: 'التاريخ' } },
      { key: 'status', type: 'select', required: true, list: true, default: 'present', label: { en: 'Status', ar: 'الحالة' }, options: [
        { value: 'present', label: { en: 'Present', ar: 'حاضر' }, tone: 'green' }, { value: 'late', label: { en: 'Late', ar: 'متأخر' }, tone: 'amber' },
        { value: 'absent', label: { en: 'Absent', ar: 'غائب' }, tone: 'red' }, { value: 'leave', label: { en: 'On leave', ar: 'إجازة' }, tone: 'blue' }] },
      { key: 'check_in', type: 'text', list: true, label: { en: 'Check-in (HH:MM)', ar: 'وقت الحضور (HH:MM)' } },
      { key: 'check_out', type: 'text', list: true, label: { en: 'Check-out (HH:MM)', ar: 'وقت الانصراف (HH:MM)' } },
      { key: 'hours', type: 'number', list: true, default: 0, label: { en: 'Hours worked', ar: 'ساعات العمل' } },
    ],
  },
  {
    key: 'leave', module: 'leave', icon: 'CalendarOff', label: { singular: { en: 'Leave request', ar: 'طلب إجازة' }, plural: { en: 'Leave', ar: 'الإجازات' } },
    titleField: 'note', statusField: 'status', roles: { read: STAFF, write: ['admin', 'hr', 'manager'], delete: HR }, sort: { field: 'from_date', dir: 'desc' },
    fields: [
      { key: 'employee_id', type: 'ref', ref: 'employees', required: true, list: true, label: { en: 'Employee', ar: 'الموظف' } },
      { key: 'kind', type: 'select', required: true, list: true, default: 'annual', label: { en: 'Type', ar: 'النوع' }, options: [
        { value: 'annual', label: { en: 'Annual', ar: 'اعتيادية' } }, { value: 'sick', label: { en: 'Sick', ar: 'مرضية' } }, { value: 'unpaid', label: { en: 'Unpaid', ar: 'بدون أجر' } }] },
      { key: 'from_date', type: 'date', required: true, list: true, label: { en: 'From', ar: 'من' } },
      { key: 'to_date', type: 'date', required: true, list: true, label: { en: 'To', ar: 'إلى' } },
      { key: 'days', type: 'number', required: true, list: true, label: { en: 'Days', ar: 'عدد الأيام' } },
      { key: 'status', type: 'select', required: true, list: true, default: 'pending', label: { en: 'Status', ar: 'الحالة' }, options: [
        { value: 'pending', label: { en: 'Pending', ar: 'معلق' }, tone: 'amber' }, { value: 'approved', label: { en: 'Approved', ar: 'موافق عليه' }, tone: 'green' }, { value: 'rejected', label: { en: 'Rejected', ar: 'مرفوض' }, tone: 'red' }] },
      { key: 'note', type: 'text', label: { en: 'Note', ar: 'ملاحظة' } },
    ],
  },
  {
    key: 'payroll', module: 'payroll', icon: 'Banknote', label: { singular: { en: 'Payslip', ar: 'قسيمة راتب' }, plural: { en: 'Payroll', ar: 'الرواتب' } },
    titleField: 'pay_date', statusField: 'status', roles: { read: HR, write: HR, delete: ['admin'] }, sort: { field: 'pay_date', dir: 'desc' },
    fields: [
      { key: 'employee_id', type: 'ref', ref: 'employees', required: true, list: true, label: { en: 'Employee', ar: 'الموظف' } },
      { key: 'pay_date', type: 'date', required: true, list: true, label: { en: 'Pay date', ar: 'تاريخ الصرف' } },
      { key: 'base', type: 'money', required: true, list: true, label: { en: 'Base salary', ar: 'الراتب الأساسي' } },
      { key: 'allowances', type: 'money', default: 0, list: true, label: { en: 'Allowances', ar: 'البدلات' } },
      { key: 'deductions', type: 'money', default: 0, list: true, label: { en: 'Deductions (tax, insurance, absence)', ar: 'الخصومات (ضريبة، تأمينات، غياب)' } },
      { key: 'net', type: 'money', list: true, computed: { op: 'sum', add: ['base', 'allowances'], sub: ['deductions'] }, label: { en: 'Net pay', ar: 'صافي الراتب' } },
      { key: 'status', type: 'select', required: true, list: true, default: 'draft', label: { en: 'Status', ar: 'الحالة' }, options: [
        { value: 'draft', label: { en: 'Draft', ar: 'مسودة' }, tone: 'gray' }, { value: 'paid', label: { en: 'Paid', ar: 'مصروف' }, tone: 'green' }] },
    ],
  },
];
