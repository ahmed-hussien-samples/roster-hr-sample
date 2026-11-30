import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { config } from '../../app.config.ts';
import type { L } from '../../shared/types.ts';
type Lang = 'en' | 'ar';
const dict: Record<string, L> = {
  signIn: { en: 'Sign in', ar: 'تسجيل الدخول' }, email: { en: 'Email', ar: 'البريد الإلكتروني' },
  password: { en: 'Password', ar: 'كلمة المرور' }, signOut: { en: 'Sign out', ar: 'تسجيل الخروج' },
  dashboard: { en: 'Dashboard', ar: 'لوحة التحكم' }, reports: { en: 'Reports', ar: 'التقارير' }, users: { en: 'Users', ar: 'المستخدمون' },
  add: { en: 'Add', ar: 'إضافة' }, save: { en: 'Save', ar: 'حفظ' }, cancel: { en: 'Cancel', ar: 'إلغاء' }, delete: { en: 'Delete', ar: 'حذف' },
  edit: { en: 'Edit', ar: 'تعديل' }, search: { en: 'Search…', ar: 'بحث…' }, all: { en: 'All', ar: 'الكل' },
  empty: { en: 'Nothing here yet.', ar: 'لا توجد بيانات بعد.' }, confirmDelete: { en: 'Delete this record?', ar: 'حذف هذا السجل؟' },
  sample: { en: 'Sample data. Everything you see here is made up for demonstration.', ar: 'بيانات تجريبية. كل ما تراه هنا مُختلق لأغراض العرض فقط.' },
  resetSample: { en: 'Reset sample data', ar: 'إعادة تعيين البيانات التجريبية' },
  list: { en: 'List', ar: 'قائمة' }, board: { en: 'Board', ar: 'لوحة' }, whatsapp: { en: 'WhatsApp', ar: 'واتساب' },
  print: { en: 'Print / PDF', ar: 'طباعة / PDF' }, preview: { en: 'Preview', ar: 'معاينة' }, addItem: { en: 'Add line', ar: 'إضافة بند' },
  desc: { en: 'Description', ar: 'الوصف' }, qty: { en: 'Qty', ar: 'الكمية' }, price: { en: 'Price', ar: 'السعر' }, total: { en: 'Total', ar: 'الإجمالي' },
  period: { en: 'Period', ar: 'الفترة' }, exportCsv: { en: 'Export CSV', ar: 'تصدير CSV' }, none: { en: '—', ar: '—' },
  name: { en: 'Name', ar: 'الاسم' }, role: { en: 'Role', ar: 'الدور' }, active: { en: 'Active', ar: 'نشط' }, newUser: { en: 'New user', ar: 'مستخدم جديد' },
  demoLogins: { en: 'Demo logins (password: demo1234)', ar: 'حسابات تجريبية (كلمة المرور: demo1234)' },
  menu: { en: 'Menu', ar: 'القائمة' }, language: { en: 'Language', ar: 'اللغة' }, theme: { en: 'Theme', ar: 'المظهر' },
  readOnly: { en: 'Read only for your role.', ar: 'للقراءة فقط حسب صلاحيتك.' }, yes: { en: 'Yes', ar: 'نعم' }, no: { en: 'No', ar: 'لا' },
  select: { en: 'Select…', ar: 'اختر…' }, errorGeneric: { en: 'Something went wrong', ar: 'حدث خطأ ما' }, totalRow: { en: 'Total', ar: 'المجموع' },
  count: { en: 'Count', ar: 'العدد' }, newPassword: { en: 'New password (optional)', ar: 'كلمة مرور جديدة (اختياري)' },
};
interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string; l: (x?: L) => string; dir: 'ltr' | 'rtl'; money: (n: number) => string; date: (d?: string | null) => string }
const C = createContext<Ctx>(null as any);
export function I18nProvider({ children }: { children: ReactNode }) {
  const stored = localStorage.getItem('roster.lang') as Lang | null;
  const [lang, setLangState] = useState<Lang>(stored && config.languages.enabled.includes(stored) ? stored : config.languages.default);
  const setLang = (l: Lang) => { localStorage.setItem('roster.lang', l); setLangState(l); };
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = '[Sample] ' + config.brand.name.en; }, [lang]);
  const v = useMemo<Ctx>(() => ({
    lang, setLang, dir: lang === 'ar' ? 'rtl' : 'ltr',
    t: (k) => dict[k]?.[lang] ?? k,
    l: (x) => (x ? x[lang] : ''),
    money: (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { style: 'currency', currency: config.brand.currency, maximumFractionDigits: 2 }).format(n || 0),
    date: (d) => (d ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' }).format(new Date(d)) : ''),
  }), [lang]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export const useI18n = () => useContext(C);
