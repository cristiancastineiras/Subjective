import { defineButton } from '@sub/core/button'
import { defineCommand } from '@sub/core/command'
import { shortcutLabel } from '@sub/core/keys'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "command",
  title: "Command palette",
  group: "Navigation",
  description: "A modal search over commands and pages, opened from a button or Ctrl+K (⌘K on a Mac). The caret stays in the field while the arrows move, Enter runs, Esc closes and focus returns to where it was.",
  define: () => {
    defineButton()
    defineText()
    defineCommand()
  },
  html: `
<div class="stack">
  <sub-button variant="secondary" icon="search" id="open-palette">Search commands</sub-button>
  <sub-text tone="muted" size="sm">Or press <kbd id="palette-keys">Ctrl+K</kbd> anywhere on this page.</sub-text>
  <sub-command label="Search commands and pages" placeholder="Type a command or search…" shortcut="mod+k">
    <sub-option value="new-project" group="Suggestions" description="Start from a template">New project</sub-option>
    <sub-option value="invite" group="Suggestions">Invite people</sub-option>
    <sub-option value="theme" group="Suggestions" description="Light, dark or the system's">Change theme</sub-option>
    <sub-option href="#atlas" group="Projects" description="Production">Atlas</sub-option>
    <sub-option href="#billing-api" group="Projects" description="Preview">Billing API</sub-option>
    <sub-option href="#docs" group="Help" description="Guides and API reference">Documentation</sub-option>
    <sub-option value="shortcuts" group="Help">Keyboard shortcuts</sub-option>
    <sub-option value="delete" group="Danger zone" disabled description="Only owners can delete">Delete workspace</sub-option>
  </sub-command>
</div>
`,
  tokens: ["command", "listbox"],
  keyboard: [
    ["Ctrl+K, ⌘K", "Open or close the palette from anywhere on the page"],
    ["Up, Down", "Move through the commands (the caret stays in the field)"],
    ["Enter", "Run the highlighted command"],
    ["Esc", "Close; focus goes back to where it was"],
  ],
  setup(preview, log) {
    const palette = preview.querySelector<HTMLElementTagNameMap['sub-command']>('sub-command')
    if (!palette) return
    const keys = preview.querySelector('#palette-keys')
    if (keys) keys.textContent = shortcutLabel('mod+k')
    preview.querySelector('#open-palette')?.addEventListener('click', () => palette.show())
    palette.addEventListener('sub-select', (event) => log(`Ran: ${(event as CustomEvent<{ label: string }>).detail.label}`))
    // a real app routes these (configure({ navigate }) or this event); the example only says where it would go
    palette.addEventListener('sub-navigate', (event) => {
      event.preventDefault()
      log(`Go to ${(event as CustomEvent<{ href: string }>).detail.href}`)
    })
  },
} satisfies Demo
