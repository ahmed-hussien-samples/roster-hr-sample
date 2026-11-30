import { useCallback, useEffect, useState } from 'react';
import { api } from './api.ts';
export type Row = Record<string, any>;
export function useRows(entityKey: string) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => api<Row[]>(`/e/${entityKey}`).then((r) => { setRows(r); setError(''); }).catch((e) => { setError(e.message); setRows([]); }), [entityKey]);
  useEffect(() => { setRows(null); reload(); }, [reload]);
  return { rows, error, reload };
}
const optCache = new Map<string, Promise<{ id: number; title: string }[]>>();
export function useOptions(ref?: string, bust = 0) {
  const [opts, setOpts] = useState<{ id: number; title: string }[]>([]);
  useEffect(() => { if (!ref) return; api(`/e/${ref}/options`).then(setOpts).catch(() => setOpts([])); }, [ref, bust]);
  return opts;
}
export { optCache };
