import { addUsers, day, put } from './shared/seedutil.ts';
export async function seed(db: any, ctx0: any) {
  const ctx = { ...ctx0, db };
  await addUsers(ctx, [['Nour Admin', 'admin@demo.test', 'admin'], ['Hala HR', 'hr@demo.test', 'hr'], ['Mazen Manager', 'manager@demo.test', 'manager'], ['Vera Viewer', 'viewer@demo.test', 'viewer']]);
  const E: [string, string, string, number, number][] = [
    ['Ahmed Samy', 'Operations lead', 'ops', 420, 18000], ['Sara Moussa', 'Sales executive', 'sales', 300, 12000], ['Karim Ezzat', 'Accountant', 'finance', 700, 15000],
    ['Mariam Wagdy', 'Front-end developer', 'tech', 200, 22000], ['Omar Lasheen', 'Support agent', 'support', 120, 9000], ['Yasmin Bakr', 'Sales executive', 'sales', 520, 12000], ['Tamer Gaber', 'Warehouse clerk', 'ops', 900, 8000],
  ];
  const e: number[] = [];
  for (const [name, position, department, hired, salary] of E) e.push((await put(ctx, 'employees', { name, position, department, phone: '+2010000005' + String(10 + e.length), email: name.split(' ')[0].toLowerCase() + '@example.test', hire_date: day(-hired), status: name === 'Omar Lasheen' ? 'on_leave' : 'active' }))!);
  const sal = E.map((x) => x[4]);
  // two weeks of attendance (skip Fri/Sat)
  for (let off = -13; off <= 0; off++) {
    const dt = new Date(Date.now() + off * 86400000); const dow = dt.getUTCDay();
    if (dow === 5 || dow === 6) continue;
    for (let i = 0; i < e.length; i++) {
      const k = (off * 7 + i * 3) % 11; // deterministic pseudo-variation
      const status = i === 4 && off > -6 ? 'leave' : k === 0 ? 'absent' : k === 1 || k === 5 ? 'late' : 'present';
      const ci = status === 'late' ? '09:40' : '09:00'; const co = '17:00';
      await put(ctx, 'attendance', { employee_id: e[i], date: day(off), status, check_in: status === 'absent' || status === 'leave' ? '' : ci, check_out: status === 'absent' || status === 'leave' ? '' : co, hours: status === 'absent' || status === 'leave' ? 0 : status === 'late' ? 7.3 : 8 });
    }
  }
  await put(ctx, 'leave', { employee_id: e[4], kind: 'sick', from_date: day(-5), to_date: day(1), days: 7, status: 'approved', note: 'Medical leave' });
  await put(ctx, 'leave', { employee_id: e[1], kind: 'annual', from_date: day(14), to_date: day(18), days: 5, status: 'pending', note: 'Family trip' });
  await put(ctx, 'leave', { employee_id: e[3], kind: 'annual', from_date: day(20), to_date: day(22), days: 3, status: 'pending', note: '' });
  await put(ctx, 'leave', { employee_id: e[0], kind: 'annual', from_date: day(-40), to_date: day(-36), days: 5, status: 'approved', note: 'Holiday' });
  await put(ctx, 'leave', { employee_id: e[6], kind: 'unpaid', from_date: day(-20), to_date: day(-19), days: 2, status: 'rejected', note: 'Busy period' });
  for (const m of [-60, -30]) for (let i = 0; i < e.length; i++) await put(ctx, 'payroll', { employee_id: e[i], pay_date: day(m), base: sal[i], allowances: 500, deductions: Math.round(sal[i] * 0.11), status: 'paid' });
  for (let i = 0; i < e.length; i++) await put(ctx, 'payroll', { employee_id: e[i], pay_date: day(0), base: sal[i], allowances: 500, deductions: Math.round(sal[i] * 0.11), status: 'draft' });
}
