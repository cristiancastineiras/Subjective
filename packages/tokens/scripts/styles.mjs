// STYLE PACKS: a complete look made only of token values. `<html data-sub-style="minimal">` (or any element) and
// every component inside takes it; no component code changes. The generator (packages/core/scripts/
// gen-theme-defaults.mjs) writes styles/<name>.css from these, re-declaring the component tokens that derive from
// what a style changes (a custom property resolves where it is declared); check-contrast.mjs verifies its colours
// with the same pairs as the themes.
//
// What a style may set:
//   shared    any token of primitives.css / semantic.css, the style hooks below, or a component token
//   light     the semantic colours of themes/light.css (same names, without --sub-color-)
//   dark      the same for the dark mode
//
// Style hooks (no value by default, so the raw look stays flat):
//   --sub-shadow-control   buttons, fields, segmented controls        --sub-shadow-surface   cards
//   --sub-shadow-popup     menus, listboxes, popovers, toasts, tour   --sub-shadow-overlay   dialogs, drawers
//   --sub-popup-border-color   border of popups and dialogs (default: the control border)
//   --sub-field-border-color   border of text fields and select triggers
//   --sub-segmented-border-color, --sub-button-secondary-border-color, --sub-button-tertiary-color
//   --sub-press-offset, --sub-press-scale   how a button reacts to a press (default 1px down, no scale)

/** "Minimal": the neutral, softly rounded, lightly elevated look of shadcn/ui and similar kits, kept WCAG 2.2 AA. */
export const minimal = {
  name: 'minimal',
  title: 'Minimal',
  description: 'Neutral zinc palette, corners on a size scale (4/8/12/16px), 1px borders, soft elevation, 14px controls, 36px targets (WCAG 2.5.8 AA).',
  shared: {
    '--sub-font-sans': '"Geist", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    '--sub-weight-semibold': '500',
    '--sub-weight-bold': '600',
    // one master radius: badges 4px, controls 8px, cards and menus 12px, dialogs 16px, nested corners concentric
    '--sub-control-radius': '0.5rem',
    '--sub-control-border-width': '1px',
    '--sub-surface-border-width': '1px',
    '--sub-border-width-base': '1px',
    '--sub-control-font-size': 'var(--sub-text-sm)',
    // 36px: WCAG 2.5.8 (AA) asks for 24px; the raw style's 44px is the AAA 2.5.5 level
    '--sub-target-size': '2.25rem',
    '--sub-control-min-size': '2.25rem',
    '--sub-control-padding-inline': 'var(--sub-space-4)',
    // focus: a 2px ring with a 2px gap in the page colour (the inner "ring" is the gap)
    '--sub-focus-width': '2px',
    '--sub-focus-inner-width': '2px',
    '--sub-shadow-control': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    '--sub-shadow-surface': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    '--sub-shadow-popup': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    '--sub-shadow-overlay': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    // popups and dialogs are not controls: a subtle edge is enough. Control boundaries (fields, outlined buttons, the
    // segmented strip) keep the 3:1 border, as the library's audit requires (WCAG 1.4.11)
    '--sub-popup-border-color': 'var(--sub-color-border-subtle)',
    '--sub-button-tertiary-color': 'var(--sub-color-text)',
    '--sub-press-offset': '0px',
    '--sub-press-scale': '0.98',
    '--sub-field-label-size': 'var(--sub-text-sm)',
    '--sub-field-label-weight': '500',
    '--sub-button-font-weight': '500',
    '--sub-checkbox-size': '1rem',
    '--sub-checkbox-label-size': 'var(--sub-text-sm)',
  },
  light: {
    page: '#ffffff',
    surface: '#ffffff',
    'surface-raised': '#ffffff',
    'surface-hover': '#f4f4f5',
    'surface-sunken': '#f4f4f5',
    overlay: 'rgb(0 0 0 / 0.5)',
    text: '#09090b',
    muted: '#65656e',
    // control boundaries keep 3:1 (WCAG 1.4.11); dividers and popup edges use the subtle one
    border: '#8a8a93',
    'border-subtle': '#e4e4e7',
    accent: '#18181b',
    'on-accent': '#fafafa',
    'accent-hover': '#3f3f46',
    'accent-active': '#09090b',
    'accent-subtle': '#f4f4f5',
    'on-accent-subtle': '#18181b',
    focus: '#18181b',
    'focus-inner': '#ffffff',
    link: '#18181b',
    'link-hover': '#3f3f46',
    'link-visited': '#5b21b6',
    disabled: '#f4f4f5',
    'on-disabled': '#71717a',
    danger: '#c81e1e',
    'danger-subtle': '#fef2f2',
    'danger-solid': '#dc2626',
    'danger-solid-hover': '#b91c1c',
    'on-danger-solid': '#ffffff',
    success: '#15803d',
    'success-subtle': '#f0fdf4',
    warning: '#a14d07',
    'warning-subtle': '#fefce8',
    info: '#1d4ed8',
    'info-subtle': '#eff6ff',
  },
  dark: {
    page: '#09090b',
    surface: '#09090b',
    'surface-raised': '#18181b',
    'surface-hover': '#27272a',
    'surface-sunken': '#18181b',
    overlay: 'rgb(0 0 0 / 0.7)',
    text: '#fafafa',
    muted: '#a1a1aa',
    border: '#7d7d87',
    'border-subtle': '#27272a',
    accent: '#fafafa',
    'on-accent': '#18181b',
    'accent-hover': '#e4e4e7',
    'accent-active': '#ffffff',
    'accent-subtle': '#27272a',
    'on-accent-subtle': '#fafafa',
    focus: '#d4d4d8',
    'focus-inner': '#09090b',
    link: '#fafafa',
    'link-hover': '#d4d4d8',
    'link-visited': '#c4b5fd',
    disabled: '#27272a',
    'on-disabled': '#a1a1aa',
    danger: '#f87171',
    'danger-subtle': '#3b0d0d',
    'danger-solid': '#f87171',
    'danger-solid-hover': '#fca5a5',
    'on-danger-solid': '#09090b',
    success: '#4ade80',
    'success-subtle': '#052e16',
    warning: '#facc15',
    'warning-subtle': '#3a2a05',
    info: '#60a5fa',
    'info-subtle': '#172554',
  },
}

export const styles = [minimal]
