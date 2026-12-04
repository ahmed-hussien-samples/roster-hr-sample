// Solid-colour palettes (no gradients). Pass brand colours; neutrals can be overridden.
export interface Brand { primary: string; primaryDark: string; primaryText?: string; primaryDarkText?: string; sidebar?: string; sidebarDark?: string }
export function makeTheme(b: Brand) {
  return {
    light: {
      background: '#f5f6f8', foreground: '#14171f', card: '#ffffff', muted: '#eceef2', 'muted-foreground': '#566070', border: '#d6dae1',
      primary: b.primary, 'primary-foreground': b.primaryText ?? '#ffffff', sidebar: b.sidebar ?? '#1b2230', 'sidebar-foreground': '#f1f3f7', danger: '#b42318',
    },
    dark: {
      background: '#0f1217', foreground: '#eceff4', card: '#181c24', muted: '#222833', 'muted-foreground': '#a2adbd', border: '#2e3644',
      primary: b.primaryDark, 'primary-foreground': b.primaryDarkText ?? '#0b0f14', sidebar: b.sidebarDark ?? '#0a0d12', 'sidebar-foreground': '#e6e9ef', danger: '#f97066',
    },
  };
}
