// Per-entity server hooks. Base projects override this file.
export type HookCtx = { db: any; insert: (table: string, obj: Record<string, any>) => Promise<number> };
export const hooks: Record<string, { afterCreate?: (row: any, ctx: HookCtx) => Promise<void> }> = {};
