export type L = { en: string; ar: string };
export type Tone = 'gray' | 'blue' | 'green' | 'amber' | 'red';
export type Computed =
  | { op: 'items'; from: string }
  | { op: 'sum'; add: string[]; sub?: string[] }
  | { op: 'mul'; of: [string, string] }
  | { op: 'pct'; of: string; rate: string };
export type FieldType =
  | 'text' | 'textarea' | 'number' | 'money' | 'date' | 'select' | 'ref'
  | 'phone' | 'email' | 'bool' | 'items';
export interface Option { value: string; label: L; tone?: Tone }
export interface Field {
  key: string; type: FieldType; label: L; required?: boolean; options?: Option[];
  ref?: string; list?: boolean; computed?: Computed; default?: unknown; readonly?: boolean;
}
export interface Entity {
  key: string; module: string; icon: string;
  label: { singular: L; plural: L };
  fields: Field[]; titleField: string; statusField?: string; board?: boolean;
  printable?: { title: L; partyField?: string; numberField?: string; dateField?: string };
  roles: { read: string[]; write: string[]; delete?: string[] };
  sort?: { field: string; dir: 'asc' | 'desc' };
}
export interface Card { label: L; entity: string; agg: 'count' | 'sum'; field?: string; format?: 'money'; where?: Where; tone?: Tone }
export interface Where { field: string; in?: string[]; notIn?: string[] }
export interface Chart { label: L; entity: string; groupBy: string; agg: 'count' | 'sum'; field?: string; where?: Where }
export interface Report {
  key: string; label: L; entity: string; dateField: string; period: 'month' | 'none';
  groupField?: string; sumFields: string[]; where?: Where;
}
export interface AppConfig {
  brand: { name: L; tagline: L; logo: string; logoDark: string; currency: string };
  theme: { light: Record<string, string>; dark: Record<string, string> };
  languages: { enabled: ('en' | 'ar')[]; default: 'en' | 'ar' };
  modules: Record<string, boolean>;
  roles: { key: string; label: L }[];
  sampleBanner: boolean;
  whatsappTemplate?: L;
  dashboard: { cards: Card[]; charts: Chart[] };
  reports: Report[];
  nav: { entity?: string; page?: 'dashboard' | 'reports' | 'users'; module?: string }[];
}
