import { defineBreadcrumbs } from '@sub/core/breadcrumbs'
import { defineButton } from '@sub/core/button'
import { defineDivider } from '@sub/core/divider'
import { defineDropdown } from '@sub/core/dropdown'
import { defineFlex } from '@sub/core/flex'
import { defineHeading } from '@sub/core/heading'
import { defineIconButton } from '@sub/core/icon-button'
import { defineInput } from '@sub/core/input'
import { defineLayout } from '@sub/core/layout'
import { defineNavMenu } from '@sub/core/nav-menu'
import { defineTabs } from '@sub/core/tabs'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-navbar",
  title: "App navbar",
  group: "Examples",
  description: "The top of a product: brand, navigation with a disclosure group (not an ARIA menu), search, notifications whose count is in the name, an account menu, breadcrumbs and the page's tabs.",
  define: () => {
    defineLayout()
    defineFlex()
    defineNavMenu()
    defineInput()
    defineIconButton()
    defineDropdown()
    defineDivider()
    defineBreadcrumbs()
    defineHeading()
    defineText()
    defineButton()
    defineTabs()
  },
  html: `
<sub-stack gap="4" class="wide">
  <sub-flex justify="between" align="end" gap="4" wrap>
    <sub-flex align="center" gap="6" wrap>
      <sub-button variant="tertiary" href="#acme">Acme</sub-button>
      <sub-nav-menu label="Acme" orientation="horizontal">
        <a href="#overview" aria-current="page">Overview</a>
        <sub-nav-group label="Products"><a href="#analytics">Analytics</a><a href="#billing">Billing</a><a href="#automation">Automation</a></sub-nav-group>
        <a href="#customers">Customers</a>
        <a href="#docs">Docs</a>
      </sub-nav-menu>
    </sub-flex>
    <sub-flex align="end" gap="2" wrap>
      <sub-input type="search" name="q" label="Search" autocomplete="off" no-indicator></sub-input>
      <sub-icon-button icon="notifications" label="Notifications, 3 unread"></sub-icon-button>
      <sub-dropdown label="Ada Lovelace">
        <sub-option value="profile">Profile</sub-option>
        <sub-option value="settings">Settings</sub-option>
        <sub-option value="sign-out">Sign out</sub-option>
      </sub-dropdown>
    </sub-flex>
  </sub-flex>
  <sub-divider decorative></sub-divider>
  <sub-breadcrumbs label="You are here"><a href="#home">Home</a><a href="#projects">Projects</a><span>Atlas</span></sub-breadcrumbs>
  <sub-flex justify="between" align="center" gap="4" wrap>
    <sub-stack gap="1">
      <sub-heading level="3" size="3">Atlas</sub-heading>
      <sub-text tone="muted">Production · deployed 12 minutes ago</sub-text>
    </sub-stack>
    <sub-flex gap="2" wrap>
      <sub-button variant="secondary">Share</sub-button>
      <sub-button>New deployment</sub-button>
    </sub-flex>
  </sub-flex>
  <sub-tabs label="Atlas">
    <sub-tab-panel label="Overview"><sub-text>Traffic is normal. 3 deployments this week, all healthy.</sub-text></sub-tab-panel>
    <sub-tab-panel label="Deployments"><sub-text>The latest deployment finished in 48 seconds.</sub-text></sub-tab-panel>
    <sub-tab-panel label="Settings"><sub-text>Domains, environment variables and team access.</sub-text></sub-tab-panel>
  </sub-tabs>
</sub-stack>
`,
  tokens: ["nav-menu", "tabs", "button"],
  keyboard: [
    ["Tab", "Brand, each link, the Products group, search, notifications, account"],
    ["Enter, Space", "Open the Products group or the account menu"],
    ["Arrow keys", "Move inside the account menu and between tabs"],
  ],
  setup(preview, log) {
    const nav = preview.querySelector('sub-nav-menu')
    // A real app routes these links; here they mark themselves current, as a router would
    nav?.addEventListener('click', (event) => {
      const link = (event.target as Element).closest?.('a')
      if (!link) return
      event.preventDefault()
      for (const a of nav.querySelectorAll('a')) a.removeAttribute('aria-current')
      link.setAttribute('aria-current', 'page')
      log(`Navigated to ${link.textContent}`)
    })
    preview.querySelector('sub-dropdown')?.addEventListener('sub-select', (event) => log(`Account: ${(event as CustomEvent<{ value: string }>).detail.value}`))
    preview.querySelector('sub-input')?.addEventListener('change', (event) => log(`Search: ${(event.target as HTMLElement & { value: string }).value}`))
  },
} satisfies Demo
