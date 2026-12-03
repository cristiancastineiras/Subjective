/**
 * The WCAG 2.2 success criteria and WAI-ARIA APG patterns SUB cites, with their official pages. One table for the
 * audit (each check links to what it measures) and for the components' references (why each one is built so).
 */
export type WcagLevel = 'A' | 'AA' | 'AAA'

export interface Criterion {
  sc: string
  title: string
  level: WcagLevel
  /** Understanding WCAG 2.2 page */
  url: string
}

const UNDERSTANDING = 'https://www.w3.org/WAI/WCAG22/Understanding/'

// [number, title, level, slug of its Understanding page]
const TABLE: Array<[string, string, WcagLevel, string]> = [
  ['1.1.1', 'Non-text Content', 'A', 'non-text-content'],
  ['1.2.1', 'Audio-only and Video-only (Prerecorded)', 'A', 'audio-only-and-video-only-prerecorded'],
  ['1.2.2', 'Captions (Prerecorded)', 'A', 'captions-prerecorded'],
  ['1.2.3', 'Audio Description or Media Alternative (Prerecorded)', 'A', 'audio-description-or-media-alternative-prerecorded'],
  ['1.4.2', 'Audio Control', 'A', 'audio-control'],
  ['1.3.1', 'Info and Relationships', 'A', 'info-and-relationships'],
  ['1.3.2', 'Meaningful Sequence', 'A', 'meaningful-sequence'],
  ['1.3.5', 'Identify Input Purpose', 'AA', 'identify-input-purpose'],
  ['1.4.1', 'Use of Color', 'A', 'use-of-color'],
  ['1.4.3', 'Contrast (Minimum)', 'AA', 'contrast-minimum'],
  ['1.4.4', 'Resize Text', 'AA', 'resize-text'],
  ['1.4.8', 'Visual Presentation', 'AAA', 'visual-presentation'],
  ['1.4.10', 'Reflow', 'AA', 'reflow'],
  ['1.4.11', 'Non-text Contrast', 'AA', 'non-text-contrast'],
  ['1.4.12', 'Text Spacing', 'AA', 'text-spacing'],
  ['1.4.13', 'Content on Hover or Focus', 'AA', 'content-on-hover-or-focus'],
  ['2.1.1', 'Keyboard', 'A', 'keyboard'],
  ['2.1.2', 'No Keyboard Trap', 'A', 'no-keyboard-trap'],
  ['2.1.4', 'Character Key Shortcuts', 'A', 'character-key-shortcuts'],
  ['2.2.1', 'Timing Adjustable', 'A', 'timing-adjustable'],
  ['2.2.2', 'Pause, Stop, Hide', 'A', 'pause-stop-hide'],
  ['2.3.3', 'Animation from Interactions', 'AAA', 'animation-from-interactions'],
  ['2.4.1', 'Bypass Blocks', 'A', 'bypass-blocks'],
  ['2.4.3', 'Focus Order', 'A', 'focus-order'],
  ['2.4.4', 'Link Purpose (In Context)', 'A', 'link-purpose-in-context'],
  ['2.4.6', 'Headings and Labels', 'AA', 'headings-and-labels'],
  ['2.4.7', 'Focus Visible', 'AA', 'focus-visible'],
  ['2.4.8', 'Location', 'AAA', 'location'],
  ['2.4.11', 'Focus Not Obscured (Minimum)', 'AA', 'focus-not-obscured-minimum'],
  ['2.4.13', 'Focus Appearance', 'AAA', 'focus-appearance'],
  ['2.5.1', 'Pointer Gestures', 'A', 'pointer-gestures'],
  ['2.5.3', 'Label in Name', 'A', 'label-in-name'],
  ['2.5.5', 'Target Size (Enhanced)', 'AAA', 'target-size-enhanced'],
  ['2.5.7', 'Dragging Movements', 'AA', 'dragging-movements'],
  ['2.5.8', 'Target Size (Minimum)', 'AA', 'target-size-minimum'],
  ['3.1.1', 'Language of Page', 'A', 'language-of-page'],
  ['3.2.2', 'On Input', 'A', 'on-input'],
  ['3.2.5', 'Change on Request', 'AAA', 'change-on-request'],
  ['3.3.1', 'Error Identification', 'A', 'error-identification'],
  ['3.3.2', 'Labels or Instructions', 'A', 'labels-or-instructions'],
  ['3.3.3', 'Error Suggestion', 'AA', 'error-suggestion'],
  ['3.3.4', 'Error Prevention (Legal, Financial, Data)', 'AA', 'error-prevention-legal-financial-data'],
  ['3.3.7', 'Redundant Entry', 'A', 'redundant-entry'],
  ['4.1.2', 'Name, Role, Value', 'A', 'name-role-value'],
  ['4.1.3', 'Status Messages', 'AA', 'status-messages'],
]

export const WCAG: Record<string, Criterion> = Object.fromEntries(
  TABLE.map(([sc, title, level, slug]) => [sc, { sc, title, level, url: `${UNDERSTANDING}${slug}` }]),
)

export interface Pattern {
  id: string
  title: string
  url: string
}

const APG_BASE = 'https://www.w3.org/WAI/ARIA/apg/patterns/'
const APG: Array<[string, string]> = [
  ['accordion', 'Accordion'],
  ['alert', 'Alert'],
  ['alertdialog', 'Alert and Message Dialogs'],
  ['breadcrumb', 'Breadcrumb'],
  ['button', 'Button'],
  ['carousel', 'Carousel'],
  ['checkbox', 'Checkbox'],
  ['combobox', 'Combobox'],
  ['dialog-modal', 'Dialog (Modal)'],
  ['disclosure', 'Disclosure (Show/Hide)'],
  ['feed', 'Feed'],
  ['grid', 'Grid'],
  ['landmarks', 'Landmarks'],
  ['link', 'Link'],
  ['listbox', 'Listbox'],
  ['menu-button', 'Menu Button'],
  ['meter', 'Meter'],
  ['radio', 'Radio Group'],
  ['slider', 'Slider'],
  ['spinbutton', 'Spinbutton'],
  ['switch', 'Switch'],
  ['table', 'Table'],
  ['tabs', 'Tabs'],
  ['toolbar', 'Toolbar'],
  ['tooltip', 'Tooltip'],
  ['treeview', 'Tree View'],
  ['windowsplitter', 'Window Splitter'],
]

export const PATTERNS: Record<string, Pattern> = Object.fromEntries(APG.map(([id, title]) => [id, { id, title, url: `${APG_BASE}${id}/` }]))

/** The page that explains a check's reference ("WCAG 2.5.8 (AA)", "APG tabs / SubUX tabs"), when there is one */
export function referenceUrl(ref: string): string | undefined {
  const sc = ref.match(/WCAG\s*(\d\.\d\.\d{1,2})/)?.[1]
  if (sc && WCAG[sc]) return WCAG[sc].url
  const apg = ref.match(/APG\s+([a-z -]+)/i)?.[1]?.trim().toLowerCase()
  if (apg) {
    const key = apg.replace(/\s+/g, '-').replace(/^radio-group$/, 'radio').replace(/^modal-dialog$|^dialog$/, 'dialog-modal').replace(/^meter\/progress$/, 'meter')
    const found = PATTERNS[key] ?? Object.values(PATTERNS).find((p) => key.startsWith(p.id))
    if (found) return found.url
  }
  if (/WAI-ARIA/.test(ref)) return 'https://www.w3.org/TR/wai-aria-1.2/'
  return undefined
}
