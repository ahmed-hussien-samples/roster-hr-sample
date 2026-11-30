// Demo-only auth: not secure, fake hash and token, fine for fictional demo logins.
const mix = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
export function hashPassword(pw: string): string { const salt = Math.random().toString(16).slice(2, 10); return salt + ':' + mix(salt + '|' + pw) + mix(pw + '|' + salt); }
export function checkPassword(pw: string, stored: string): boolean { const [salt, h] = stored.split(':'); return !!salt && h === mix(salt + '|' + pw) + mix(pw + '|' + salt); }
export function signToken(p: { id: number; role: string }, ttlHours = 12): string { return btoa(JSON.stringify({ ...p, exp: Date.now() + ttlHours * 3600_000 })); }
export function verifyToken(t: string): { id: number; role: string } | null { try { const p = JSON.parse(atob(t)); return p.exp > Date.now() ? { id: p.id, role: p.role } : null; } catch { return null; } }
