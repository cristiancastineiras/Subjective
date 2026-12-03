/**
 * Why each component is built the way it is: the WAI-ARIA APG pattern it follows, the WCAG 2.2 criteria its
 * defaults are designed to meet, the SubUX guides behind its behaviour, and the decisions in plain words.
 *
 *   import { referencesOf } from '@sub/core/references'
 *   referencesOf('sub-tabs')  // { pattern: { title: 'Tabs', url }, criteria: [{ sc: '2.1.1', title, level, url }], why: [...] }
 *
 * Its own entry: no component imports it, so it costs nothing until a page asks for it (the playground's
 * "Why it is like this" panel, the website's catalogue, your design docs).
 */
import { PATTERNS, WCAG, type Criterion, type Pattern } from './shared/wcag'

export interface ComponentReferenceData {
  /** WAI-ARIA Authoring Practices pattern id (PATTERNS) */
  pattern?: string
  /** WCAG 2.2 success criteria (WCAG) */
  wcag: string[]
  /** SubUX guides the behaviour follows */
  guides?: string[]
  /** The decisions, one per line */
  why: string[]
}

export interface ComponentReference {
  tag: string
  pattern?: Pattern
  criteria: Criterion[]
  guides: string[]
  why: string[]
}

const R: Record<string, ComponentReferenceData> = {
  // ---------------------------------------------------------------- actions
  'sub-button': {
    pattern: 'button',
    wcag: ['4.1.2', '2.5.8', '2.5.5', '2.4.7', '1.4.11'],
    guides: ['Button hierarchy', 'Disabled states'],
    why: [
      'A native <button>, or a native <a> when it navigates: the browser gives role, keyboard and form behaviour for free.',
      'One primary per view; secondary, tertiary and danger make the hierarchy visible without reading every label.',
      'A soft-disabled button keeps focus and says why it is disabled, so nobody is left guessing.',
      'Loading is exposed with aria-busy and the label can change, not just a spinner.',
      'Buttons side by side share one radius; shape can add to the hierarchy only on purpose (--sub-button-primary-radius), never by accident.',
    ],
  },
  'sub-button-group': {
    wcag: ['1.3.1', '2.5.8'],
    guides: ['Button hierarchy', 'Form layout'],
    why: ['role="group" with a name tells assistive tech the buttons belong together.', 'form-actions puts Cancel left and the primary right on wide screens, and the primary first when stacked.'],
  },
  'sub-icon-button': {
    pattern: 'button',
    wcag: ['4.1.2', '1.1.1', '2.5.3', '1.4.13'],
    guides: ['Icon-only buttons'],
    why: ['The label is required: it is the accessible name and the tooltip, so sighted and screen reader users get the same words.', 'Only for universal icons (close, search, print); anything else gets a text button.'],
  },
  'sub-float-button': {
    pattern: 'button',
    wcag: ['4.1.2', '2.4.11', '2.4.3'],
    why: ['Icon-only, so the label is mandatory.', '"Back to top" moves focus to the page heading after jumping, because the button itself disappears.', 'It sits clear of content and of the phone\'s home indicator so it never hides what is focused.'],
  },
  'sub-link': {
    pattern: 'link',
    wcag: ['1.4.1', '2.4.4', '3.2.5'],
    guides: ['Links'],
    why: ['Always underlined: colour alone fails people who cannot tell the colours apart.', 'Visited links look different.', 'External links that open a new tab say so, in words read aloud.'],
  },
  'sub-menu': {
    pattern: 'menu-button',
    wcag: ['4.1.2', '2.1.1', '1.3.1'],
    guides: ['Button hierarchy'],
    why: ['A button with aria-haspopup and aria-expanded opens a real menu of menuitems: arrows move, Esc closes and returns focus.', 'For low-frequency actions only; the primary action is never hidden in a menu.', 'On a phone it becomes an action sheet within thumb reach.', 'Its items are concentric with the panel (item corner = panel corner - border - padding), so the two curves never fight.'],
  },
  'sub-dropdown': {
    pattern: 'menu-button',
    wcag: ['4.1.2', '2.1.1'],
    why: ['The same accessible menu button as <sub-menu>, under the name other libraries use.'],
  },

  // ---------------------------------------------------------------- forms
  'sub-input': {
    wcag: ['1.3.1', '3.3.1', '3.3.2', '3.3.3', '1.3.5', '4.1.3'],
    guides: ['Labels', 'Error messages in forms', 'Input types'],
    why: [
      'A visible label above the field, linked to it; never a placeholder used as a label.',
      'Errors appear on blur, in words that say how to fix them, tied to the field with aria-describedby and announced.',
      'The most specific type and autocomplete token help phones show the right keyboard and browsers autofill.',
    ],
  },
  'sub-textarea': {
    wcag: ['1.3.1', '3.3.1', '3.3.2', '4.1.3'],
    guides: ['Labels', 'Error messages in forms'],
    why: ['Same label, hint and error behaviour as the input.', 'The character count is live but polite, so it does not interrupt typing.'],
  },
  'sub-input-number': {
    pattern: 'spinbutton',
    wcag: ['4.1.2', '2.1.1', '2.5.8'],
    why: ['A native number input (Up/Down change it) plus +/- buttons with full names for pointer users.', 'Only for real quantities; codes and phone numbers are text.'],
  },
  'sub-select': {
    pattern: 'combobox',
    wcag: ['4.1.2', '2.1.1', '1.3.1', '1.4.10'],
    guides: ['Dropdowns'],
    why: [
      'Built from our own parts so the closed field and the option panel share the library\'s look and tokens.',
      'Follows the select-only combobox pattern: type to jump, arrows move, Enter chooses, Esc closes.',
      'Becomes a full-screen sheet on phones, with the field\'s name and Done.',
    ],
  },
  'sub-option': {
    wcag: ['4.1.2'],
    why: ['A declarative option shared by select, radio group, segmented, autocomplete and menus, so markup reads the same everywhere.'],
  },
  'sub-autocomplete': {
    pattern: 'combobox',
    wcag: ['4.1.2', '4.1.3', '2.1.1', '3.2.2'],
    guides: ['Autocomplete'],
    why: ['The caret stays in the input and nothing is selected by itself: a choice is only committed with Enter or a click.', 'The number of suggestions is announced politely.', 'Free text is allowed.'],
  },
  'sub-command': {
    pattern: 'combobox',
    wcag: ['2.1.1', '2.4.3', '4.1.2', '4.1.3', '2.1.4'],
    guides: ['Autocomplete'],
    why: [
      'A modal dialog: the page behind is inert, Esc closes it and focus goes back to the button that opened it.',
      'The search field is a combobox over a grouped listbox: the caret stays in the field while Up/Down move (aria-activedescendant), so typing never stops.',
      'The number of results is announced once typing settles, not on every key; no results is said in words.',
      'The shortcut is opt-in, uses a modifier (Ctrl/⌘) so it never fires while typing (WCAG 2.1.4), and should be shown on the opener.',
    ],
  },
  'sub-mentions': {
    pattern: 'combobox',
    wcag: ['4.1.2', '4.1.3', '2.1.1'],
    why: ['Suggestions appear next to the caret in the top layer and are announced, without moving focus out of the text.'],
  },
  'sub-tree-select': {
    pattern: 'treeview',
    wcag: ['4.1.2', '2.1.1', '1.3.1'],
    why: ['A field that opens an ARIA tree: arrows move, expand and collapse, typing jumps.', 'A full-screen sheet on phones.'],
  },
  'sub-cascader': {
    wcag: ['1.3.1', '3.3.2', '2.1.1'],
    why: ['Hierarchical choices as chained native-like selects: each level appears once the previous one is chosen, which is easier to understand and to operate than flying sub-menus.'],
  },
  'sub-checkbox': {
    pattern: 'checkbox',
    wcag: ['1.3.1', '4.1.2', '2.5.8', '1.4.11'],
    guides: ['Checkboxes'],
    why: ['A native checkbox inside its label: the whole row is the target.', 'Groups are a fieldset with a legend, and "select all" uses the native indeterminate state.'],
  },
  'sub-checkbox-group': {
    pattern: 'checkbox',
    wcag: ['1.3.1', '3.3.2'],
    why: ['fieldset + legend give the group its name, read before each option.'],
  },
  'sub-radio-group': {
    pattern: 'radio',
    wcag: ['1.3.1', '4.1.2', '2.1.1'],
    guides: ['Radio buttons'],
    why: ['Native radios in a fieldset: Tab enters the group and arrows move and select.', 'For 2 to 6 options; more belong in a select.', 'A disabled option explains why.'],
  },
  'sub-segmented': {
    pattern: 'radio',
    wcag: ['1.3.1', '4.1.2', '1.4.1'],
    why: ['A radio group drawn as one strip: still native radios, so it is a choice, not navigation.', 'The chosen segment is filled and bold, not just a different colour.'],
  },
  'sub-switch': {
    pattern: 'switch',
    wcag: ['4.1.2', '1.4.1', '3.2.2'],
    guides: ['Toggle switches'],
    why: ['For settings that apply immediately; anything that needs Save is a checkbox.', 'The label names the setting, never the state; the state is position and text ("On"), not colour alone.'],
  },
  'sub-slider': {
    pattern: 'slider',
    wcag: ['4.1.2', '2.1.1', '2.5.7'],
    why: ['A native range input: arrows adjust, Home/End jump, PageUp/PageDown take big steps.', 'The value is always shown as text, and valuetext gives units to screen readers.'],
  },
  'sub-rate': {
    pattern: 'radio',
    wcag: ['4.1.2', '1.1.1', '2.1.1'],
    why: ['Interactive stars are a radio group ("3 of 5 stars"); read-only stars are one image with a text alternative.'],
  },
  'sub-color-picker': {
    wcag: ['1.3.1', '3.3.2', '1.4.1'],
    why: ['The browser\'s own colour picker plus an editable hex value: keyboard and assistive tech users can always type a colour.', 'Presets have names, not just swatches.'],
  },
  'sub-date-picker': {
    pattern: 'dialog-modal',
    wcag: ['3.3.2', '2.1.1', '1.3.5', '2.5.8'],
    guides: ['Date input'],
    why: [
      'A typeable yyyy-mm-dd field first: nobody has to use the calendar.',
      'The calendar is an ARIA date grid; Esc returns to the field.',
      'mode="range" is two typeable fields with hidden names ("Start date", "End date") and a two-month calendar; a typed range that ends before it starts, or crosses a closed day, gets a written error, not a silent fix.',
      'On phones digits alone are a date, because number pads have no "-".',
    ],
  },
  'sub-time-picker': {
    wcag: ['1.3.1', '3.3.2', '2.1.1'],
    why: ['The native time input: every platform\'s own, accessible picker, with the same label, hint and error as the other fields.'],
  },
  'sub-upload': {
    wcag: ['2.1.1', '2.5.7', '3.3.1', '4.1.3'],
    guides: ['File upload'],
    why: ['A real file input behind a labelled button; drag and drop is only an extra, never the only way.', 'Problems (too big, wrong type) are written next to the file and announced.'],
  },
  'sub-transfer': {
    wcag: ['1.3.1', '2.1.1', '4.1.3', '2.5.7'],
    why: ['Two lists of native checkboxes and real buttons instead of dragging; every move is announced.'],
  },
  'sub-form': {
    wcag: ['3.3.1', '3.3.3', '2.4.3', '4.1.3'],
    guides: ['Error messages in forms'],
    why: ['All errors at once, inline, never wiping what was typed.', 'From 3 errors an error summary lists them with links and takes focus; with fewer, focus goes to the first invalid field.', 'The browser\'s own bubbles are switched off: they disappear and cannot be styled or read reliably.'],
  },
  'sub-error-summary': {
    wcag: ['3.3.1', '2.4.3', '2.4.4'],
    guides: ['Error messages in forms'],
    why: ['A heading with the count, and one link per error that moves focus to its field.'],
  },
  'sub-stepper': {
    wcag: ['1.3.1', '2.4.8', '1.4.1'],
    guides: ['Form length'],
    why: ['Always says where you are and how many steps there are ("Step 2 of 3"); the current step is aria-current="step".', 'Progress is text, a tick and position, not colour alone.'],
  },

  // ---------------------------------------------------------------- navigation
  'sub-nav-menu': {
    pattern: 'disclosure',
    wcag: ['1.3.1', '2.4.8', '4.1.2'],
    guides: ['Navigation'],
    why: ['Site navigation is a nav of links with disclosure groups, not the ARIA menu role (which is for application commands).', 'The current page is marked with aria-current="page" and drawn as a filled row (vertical) or a short underline (horizontal), always heavier: a shape and a weight, never a stripe or colour alone. In forced colours it is underlined.', 'Horizontal groups open as dropdowns in the top layer (nothing clips them) and close with Esc, focus leaving them or a press elsewhere, as in the APG disclosure navigation example.'],
  },
  'sub-anchor': {
    wcag: ['2.4.3', '2.4.8', '1.4.1'],
    why: ['"On this page" links sit on one hairline rail; the section being read lights its own segment of it, turns the text colour and gets heavier (aria-current="location"): a shape and a weight, not colour alone.', 'A jump also moves keyboard focus to the heading, which a plain hash link does not.'],
  },
  'sub-breadcrumbs': {
    pattern: 'breadcrumb',
    wcag: ['2.4.8', '1.3.1', '4.1.2'],
    guides: ['Breadcrumbs'],
    why: ['For hierarchies of 3 levels or more; the last item is the current page with aria-current="page".', 'On narrow containers only the parent shows, as "← Category".'],
  },
  'sub-pagination': {
    wcag: ['2.4.8', '1.3.1', '2.5.8'],
    guides: ['Pagination'],
    why: ['Always says where you are, "Page 3 of 24", and the current page is aria-current.', 'For goal-driven, shareable content; galleries get "Load more".'],
  },
  'sub-load-more': {
    wcag: ['4.1.3', '2.4.3'],
    guides: ['Pagination'],
    why: ['Says how much is loaded and how much is left, keeps focus on the button and announces when everything is loaded.'],
  },
  'sub-tabs': {
    pattern: 'tabs',
    wcag: ['4.1.2', '2.1.1', '1.4.1', '1.3.1'],
    guides: ['Tabs'],
    why: ['Roving tabindex: arrows move between tabs and Tab goes into the panel.', 'Underline tabs: the selected one is heavier and its 2px bar sits on the line of the list. A shape and a weight, never colour alone, and no fill that competes with the content.', 'For 2 to 7 parallel views; steps and page navigation are not tabs.'],
  },
  'sub-skip-link': {
    wcag: ['2.4.1', '2.4.7'],
    why: ['The first focusable element of the page, hidden until focused; it jumps to the content and moves focus there.'],
  },

  // ---------------------------------------------------------------- disclosure and overlays
  'sub-accordion': {
    pattern: 'accordion',
    wcag: ['4.1.2', '1.3.1', '2.1.1'],
    guides: ['Accordions'],
    why: ['Each header is a button inside a heading, so the page outline stays intact.', 'Panels are regions hidden with until-found, so find-in-page can open them.', 'Never hide critical information in one.'],
  },
  'sub-dialog': {
    pattern: 'dialog-modal',
    wcag: ['2.1.2', '2.4.3', '4.1.2', '1.4.10'],
    guides: ['Modals'],
    why: ['Built on the native <dialog>: inert page, top layer, Esc and focus return are handled by the browser.', 'Named by its heading.', 'Covers the screen on phones (or becomes a bottom sheet), with full-width buttons above the home indicator.', 'The largest element gets the roundest corner (the sheet tier), and a bottom sheet rounds only its top edge; the close button is concentric with that corner.'],
  },
  'sub-modal': {
    pattern: 'dialog-modal',
    wcag: ['2.1.2', '2.4.3', '4.1.2'],
    guides: ['Modals'],
    why: ['The dialog plus its own opener in one element, so the wiring (and the focus return) cannot be forgotten.'],
  },
  'sub-drawer': {
    pattern: 'dialog-modal',
    wcag: ['2.1.2', '2.4.3', '4.1.2'],
    why: ['A modal panel docked to an edge: the same native dialog behaviour as <sub-dialog>.'],
  },
  'sub-confirm-dialog': {
    pattern: 'alertdialog',
    wcag: ['3.3.4', '2.4.3', '2.1.1'],
    guides: ['Destructive actions'],
    why: ['A specific heading and button ("Delete project"), the consequences in words, and focus starting on Cancel so Enter is safe.', 'Esc means Cancel.'],
  },
  'sub-popconfirm': {
    pattern: 'alertdialog',
    wcag: ['3.3.4', '2.4.3'],
    why: ['A lighter confirmation next to the control; focus starts on the safe action.'],
  },
  'sub-popover': {
    pattern: 'disclosure',
    wcag: ['2.4.3', '2.1.1', '1.4.13'],
    why: ['A non-modal panel attached to its trigger: focus moves in; Esc, a click outside or tabbing out closes it.'],
  },
  'sub-tooltip': {
    pattern: 'tooltip',
    wcag: ['1.4.13', '2.1.1'],
    why: ['Shows on hover after 300ms and immediately on focus, can be dismissed with Esc and hovered without disappearing.', 'Never the only way to learn something.'],
  },
  'sub-tour': {
    pattern: 'dialog-modal',
    wcag: ['2.4.3', '2.4.11', '2.1.1'],
    why: ['One non-modal step at a time, the target outlined with the focus ring, focus moved to the step, Esc to leave.', 'Docks to the bottom on phones so it never covers what it explains.'],
  },

  // ---------------------------------------------------------------- feedback
  'sub-alert': {
    pattern: 'alert',
    wcag: ['4.1.3', '1.4.1', '2.2.1'],
    guides: ['Error messages', 'Status messages'],
    why: ['Severity is a different icon per variant plus words (a hidden "Error:" prefix when there is no title), never colour alone, so it needs no coloured stripe: a quiet tinted edge and background group the content.', 'Errors are announced assertively (role="alert"), the rest politely.', 'Nothing auto-dismisses: people read at different speeds.'],
  },
  'sub-toaster': {
    wcag: ['4.1.3', '2.2.1', '2.2.2'],
    guides: ['Status messages'],
    why: ['Short confirmations and Undo windows in a polite live region.', 'Timers pause on hover and focus; errors never auto-dismiss.'],
  },
  'sub-badge': {
    wcag: ['1.4.1', '1.4.3'],
    why: ['Colour, icon AND text: "Overdue", not just a red dot.'],
  },
  'sub-chip': {
    wcag: ['2.5.3', '4.1.2', '2.4.3'],
    why: ['The remove button names what it removes ("Remove filter: In stock"), and the app moves focus somewhere sensible after.'],
  },
  'sub-progress': {
    pattern: 'meter',
    wcag: ['4.1.2', '1.4.1'],
    guides: ['Perceived speed'],
    why: ['Determinate bars expose now/min/max and show the value as text; indeterminate ones have no fake values.'],
  },
  'sub-spinner': {
    wcag: ['4.1.3', '2.2.2'],
    guides: ['Perceived speed'],
    why: ['A named spinner is a status that says what is happening; it slows down (but never stops) with reduced motion.'],
  },
  'sub-skeleton': {
    wcag: ['4.1.3', '1.3.1'],
    guides: ['Perceived speed'],
    why: ['Matches the real layout so the page does not jump; a named skeleton is one busy status, an unnamed one is hidden from assistive tech.'],
  },
  'sub-result': {
    wcag: ['1.4.1', '1.3.1'],
    why: ['What happened, what it means and what to do next; the title says it in words, error codes are decoration.'],
  },
  'sub-empty-state': {
    wcag: ['1.3.1', '2.4.6'],
    guides: ['Empty states'],
    why: ['Explains why it is empty and offers one specific next action, with different copy for first use, no results, filters and errors.'],
  },
  'sub-video': {
    wcag: ['1.2.2', '1.2.3', '1.4.2', '2.1.1', '2.1.4', '2.2.2', '4.1.2'],
    why: [
      'The native <video> under controls that are real, named buttons and sliders; the seek slider is read as "1 minute 23 seconds of 4 minutes 56 seconds", not as a number.',
      'Captions get a toggle as soon as a track exists, and a transcript slot adds a disclosure under the player (alternatives for people who cannot hear or see it).',
      'No sound by surprise: autoplay is always muted, never starts under reduced motion, and mute is one key (M) or one button away.',
      'Single-letter shortcuts (K, M, C, F, J, L) only work while focus is inside the player, never page-wide (WCAG 2.1.4); they say what they did.',
      'The controls sit on a dark scrim with white icons, so they keep their contrast over any frame; they fade while playing and come back on any move or focus.',
    ],
  },
  'sub-watermark': {
    wcag: ['1.4.3', '2.1.1'],
    why: ['Purely visual and aria-hidden: it never blocks interaction or hides text.'],
  },

  // ---------------------------------------------------------------- data display
  'sub-table': {
    pattern: 'table',
    wcag: ['1.3.1', '4.1.2', '1.4.10', '2.1.1'],
    guides: ['Data tables'],
    why: ['A real <table> with a required caption and scoped headers.', 'Sortable headers are buttons with aria-sort; selectable rows use native checkboxes.', 'Wide tables scroll inside their own keyboard-focusable region instead of the page.'],
  },
  'sub-list': {
    wcag: ['1.3.1', '4.1.2'],
    why: ['role="list" with a name; actions inside are real, named controls.'],
  },
  'sub-tree': {
    pattern: 'treeview',
    wcag: ['4.1.2', '2.1.1', '1.3.1'],
    why: ['One tab stop: arrows move, expand and collapse, typing jumps to an item.', 'The selected item is a filled row and heavier (outlined in forced colours), not a stripe.'],
  },
  'sub-descriptions': {
    wcag: ['1.3.1'],
    why: ['Label/value pairs on a real <dl>, so assistive tech reads each value with its label.'],
  },
  'sub-statistic': {
    wcag: ['1.3.1', '1.4.1'],
    why: ['A figure always comes with its label and a comparison in words; a trend is arrow and text, never colour alone.'],
  },
  'sub-sparkline': {
    wcag: ['1.1.1', '1.4.1', '1.4.11'],
    why: [
      'An image whose name says the trend in words (first and last value, lowest and highest), computed from the data, so it is never just "graphic".',
      'The line keeps 3:1 against the surface; the trend is also in the figure next to it, never in colour alone.',
    ],
  },
  'sub-timeline': {
    wcag: ['1.3.1', '1.4.1'],
    why: ['A real ordered list; each status is an icon plus a hidden word.'],
  },
  'sub-calendar': {
    pattern: 'grid',
    wcag: ['2.1.1', '4.1.2', '1.3.1', '1.4.1', '2.4.3', '4.1.3'],
    why: [
      'The ARIA date-grid pattern: one tab stop, arrows by day and week, PageUp/PageDown by month (Shift: year), Home/End within the week.',
      'Every day is named with its full date and what matters about it: "Today, Thursday, 26 November 2026, selected", "..., unavailable", or the price shown under it.',
      'Unavailable days stay focusable (aria-disabled), so arrowing over a closed weekend never drops focus; the focus never leaves min / max, and the month arrows at the end stay focusable too.',
      'A range is two picks with a preview in between; it cannot cross an unavailable day, Esc drops a half-made one, and each step is announced.',
      'Today is a dot and a bolder number, a range is one continuous band with filled ends, unavailable days are struck through: never colour alone.',
    ],
  },
  'sub-carousel': {
    pattern: 'carousel',
    wcag: ['2.2.2', '2.5.1', '4.1.2', '1.4.10'],
    why: ['Labelled slides and real previous/next buttons; autoplay is off by default and can always be paused.', 'A swipe changes slide, and so do the buttons (single-pointer alternative).'],
  },
  'sub-card': {
    wcag: ['1.3.1', '2.4.6'],
    why: ['An <article> whose heading level follows the page outline.', 'Never a whole-card click target made with a script: put a real link in the heading or footer.', 'A full-bleed cover is clipped to the inner radius of the card (outer - border), so an image never pokes out of a rounded corner.'],
  },
  'sub-avatar': {
    wcag: ['1.1.1'],
    why: ['Always named (or explicitly decorative); falls back to initials when the image fails.'],
  },
  'sub-qrcode': {
    wcag: ['1.1.1'],
    why: ['Inline SVG with a name AND the encoded value as text, so nobody depends on a camera.'],
  },

  // ---------------------------------------------------------------- content
  'sub-text': {
    wcag: ['1.3.1', '1.4.1'],
    why: ['Uses the right element for the job (code, mark, del), and tone is never the only signal.', 'The copy button has a name and announces the result.'],
  },
  'sub-heading': {
    wcag: ['1.3.1', '2.4.6'],
    why: ['Semantic level and visual size are independent, so the outline stays correct while the design changes.'],
  },
  'sub-icon': {
    wcag: ['1.1.1'],
    why: ['Decorative by default (aria-hidden); a label turns it into an image with a name.', 'Directional icons flip in right-to-left layouts.'],
  },
  'sub-image': {
    wcag: ['1.1.1'],
    why: ['Cannot ship without a text decision: describe its purpose with alt, or mark it decorative.'],
  },
  'sub-truncate': {
    wcag: ['1.4.10', '1.4.12', '1.3.1'],
    why: ['Only the look is clipped: the full text stays in the DOM for screen readers and find-in-page, and a button shows it all.'],
  },
  'sub-divider': {
    wcag: ['1.3.1'],
    why: ['A semantic separator by default; decorative on request so it is not read as noise.'],
  },
  'sub-border-beam': {
    wcag: ['2.3.3', '2.2.2'],
    why: ['Decorative only: nothing is announced, and it stops with reduced motion, with animations off and in forced colours.'],
  },

  // ---------------------------------------------------------------- layout
  'sub-container': { wcag: ['1.4.10'], why: ['Bounded page width with a responsive gutter: never full-bleed on ultra-wide screens.'] },
  'sub-stack': { wcag: ['1.3.1'], why: ['Vertical rhythm from the 4/8px scale: related things close, unrelated things far (proximity).'] },
  'sub-prose': { wcag: ['1.4.8', '1.4.12'], why: ['A 45-75 character reading column with unitless line height, which survives text spacing changes.'] },
  'sub-flex': { wcag: ['1.4.10'], why: ['Flexbox with gaps from the spacing scale; wraps instead of overflowing.'] },
  'sub-space': { wcag: ['2.5.8'], why: ['Keeps at least 8px between targets so they are easy to hit.'] },
  'sub-grid': { wcag: ['1.4.10'], why: ['Auto-fit columns reflow by themselves down to 320px, with no media queries.'] },
  'sub-masonry': { wcag: ['1.3.2'], why: ['CSS columns keep DOM order, so reading order and visual order match.'] },
  'sub-layout': { pattern: 'landmarks', wcag: ['1.3.1', '2.4.1'], why: ['Real landmarks (header, nav, main, footer) unless embedded.', 'Below 40rem the navigation folds behind a Menu button.'] },
  'sub-splitter': { pattern: 'windowsplitter', wcag: ['2.1.1', '2.5.7', '4.1.2'], why: ['The handle is a focusable separator with arrow keys: a full keyboard alternative to dragging.'] },
  'sub-affix': { wcag: ['2.4.11'], why: ['position: sticky, reporting when it is stuck so content can make room and nothing focused gets hidden.'] },

  // ---------------------------------------------------------------- patterns and app
  'sub-chat': {
    wcag: ['4.1.3', '1.3.1', '2.2.2'],
    guides: ['UX for AI chatbots'],
    why: ['Says it is an AI and what it can do first; offers example prompts instead of a blank screen.', 'The conversation is a live log; generating can be stopped; a human is one click away.'],
  },
  'sub-chat-message': { wcag: ['1.3.1'], why: ['Assistant messages are labelled as AI and never pretend to be a person.'] },
  'sub-sortable-list': {
    wcag: ['2.5.7', '4.1.3', '2.1.1'],
    guides: ['Drag and drop'],
    why: ['Reorder with the pointer, OR the keyboard, OR visible Move up/Move down buttons.', 'Every step is announced and focus follows the item.'],
  },
  'sub-app': { wcag: ['3.1.1', '2.3.3'], why: ['One provider for theme, mode, language, direction, messages and motion, so a subtree is consistent.'] },
}

// Parts of a component point at their component
const PART_OF: Record<string, string> = {
  'sub-accordion-item': 'sub-accordion',
  'sub-tab-panel': 'sub-tabs',
  'sub-nav-group': 'sub-nav-menu',
  'sub-desc': 'sub-descriptions',
  'sub-list-item': 'sub-list',
  'sub-timeline-item': 'sub-timeline',
  'sub-tour-step': 'sub-tour',
  'sub-sortable-item': 'sub-sortable-list',
  'sub-config-provider': 'sub-app',
}

/** Everything known about why `tag` is built the way it is, with links; undefined for an unknown tag */
export function referencesOf(tag: string): ComponentReference | undefined {
  const own = R[tag] ?? R[PART_OF[tag] ?? '']
  if (!own) return undefined
  return {
    tag,
    pattern: own.pattern ? PATTERNS[own.pattern] : undefined,
    criteria: own.wcag.map((sc) => WCAG[sc]).filter((c): c is Criterion => Boolean(c)),
    guides: own.guides ?? [],
    why: own.why,
  }
}

/** Every component with references */
export const referencedTags: string[] = Object.keys(R)

export { PATTERNS, WCAG, type Criterion, type Pattern } from './shared/wcag'
