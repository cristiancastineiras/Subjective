import { defineBadge } from '@sub/core/badge'
import { defineBreadcrumbs } from '@sub/core/breadcrumbs'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineDescriptions } from '@sub/core/descriptions'
import { defineAvatar } from '@sub/core/avatar'
import { defineCommand } from '@sub/core/command'
import { defineDropdown } from '@sub/core/dropdown'
import { defineFlex } from '@sub/core/flex'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineIconButton } from '@sub/core/icon-button'
import { defineLayout } from '@sub/core/layout'
import { defineList } from '@sub/core/list'
import { defineNavMenu } from '@sub/core/nav-menu'
import { defineShell } from '@sub/core/shell'
import { defineStatistic } from '@sub/core/statistic'
import { defineTabs } from '@sub/core/tabs'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-navbar",
  title: "App navbar",
  group: "Examples",
  description: "The top of a product: brand, navigation whose groups open as dropdowns (disclosure, not an ARIA menu), search in a command palette (Ctrl+K), notifications whose count is in the name, the account menu, then the page: breadcrumbs, title, status, actions and its tabs.",
  define: () => {
    defineShell()
    defineLayout()
    defineFlex()
    defineGrid()
    defineNavMenu()
    defineIconButton()
    defineDropdown()
    defineBreadcrumbs()
    defineHeading()
    defineText()
    defineBadge()
    defineButton()
    defineTabs()
    defineCard()
    defineStatistic()
    defineList()
    defineDescriptions()
    defineCommand()
    defineAvatar()
  },
  html: `
<sub-layout embedded class="wide" style="border: var(--sub-border-width-thin) solid var(--sub-color-border-subtle); border-radius: var(--sub-surface-radius); overflow: clip; --sub-shell-padding: var(--sub-space-6)">
  <sub-flex slot="header" justify="between" align="center" gap="4" wrap style="flex: 1">
    <sub-flex align="center" gap="4" wrap>
      <sub-button variant="tertiary" href="#home" style="flex: none; --sub-button-tertiary-color: var(--sub-color-text); --sub-button-font-size: var(--sub-text-lg)">
        <svg slot="icon-start" aria-hidden="true" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="currentColor"/><path d="M12 5l6 10.5H6z" style="fill: var(--sub-color-surface)"/></svg>
        Acme
      </sub-button>
      <sub-nav-menu label="Main" orientation="horizontal">
        <a href="#projects" aria-current="page">Projects</a>
        <sub-nav-group label="Products"><a href="#hosting">Hosting</a><a href="#analytics">Analytics</a><a href="#storage">Storage</a></sub-nav-group>
        <a href="#team">Team</a>
        <a href="#docs">Docs</a>
      </sub-nav-menu>
    </sub-flex>
    <sub-flex align="center" gap="2">
      <sub-icon-button icon="search" label="Search" shortcut="Ctrl+K" id="open-search"></sub-icon-button>
      <sub-icon-button icon="notifications" label="Notifications" badge="3" badge-label="3 unread"></sub-icon-button>
      <sub-dropdown label="Ada Lovelace" variant="tertiary">
        <sub-avatar slot="start" name="Ada Lovelace" size="sm" decorative></sub-avatar>
        <sub-option value="profile">Profile</sub-option>
        <sub-option value="settings">Account settings</sub-option>
        <sub-option value="sign-out">Sign out</sub-option>
      </sub-dropdown>
    </sub-flex>
  </sub-flex>

  <sub-stack gap="6">
    <sub-breadcrumbs label="You are here"><a href="#projects">Projects</a><span>Atlas</span></sub-breadcrumbs>
    <sub-flex justify="between" align="center" gap="4" wrap>
      <sub-stack gap="1">
        <sub-flex align="center" gap="3" wrap>
          <sub-heading level="3" size="3">Atlas</sub-heading>
          <sub-badge variant="success">Production</sub-badge>
        </sub-flex>
        <sub-text tone="muted">Deployed 12 minutes ago by Ada Lovelace from main</sub-text>
      </sub-stack>
      <sub-flex gap="2" wrap>
        <sub-button variant="secondary" id="share">Share</sub-button>
        <sub-button id="deploy" loading-label="Deploying">Deploy</sub-button>
      </sub-flex>
    </sub-flex>

    <sub-tabs label="Atlas">
      <sub-tab-panel label="Overview">
        <sub-stack gap="6">
          <sub-grid style="--sub-grid-min: 12rem">
            <sub-card><sub-statistic label="Requests, last 24 hours" value="1284000" trend="up" trend-text="+6.4%"></sub-statistic></sub-card>
            <sub-card><sub-statistic label="Error rate" value="0.02" suffix="%" raw trend="flat" trend-text="No change"></sub-statistic></sub-card>
            <sub-card><sub-statistic label="Uptime, 30 days" value="99.98" suffix="%" raw trend="flat" trend-text="Within target"></sub-statistic></sub-card>
          </sub-grid>
          <sub-card heading="Recent deployments" level="4">
            <sub-list label="Recent deployments">
              <sub-list-item>
                <sub-stack gap="1">
                  <sub-text strong>Speed up the image pipeline</sub-text>
                  <sub-text tone="muted" size="sm">main · 4f2c1a9 · Ada Lovelace</sub-text>
                </sub-stack>
                <sub-flex slot="end" align="center" gap="4"><sub-text tone="muted" size="sm">12 min ago</sub-text><sub-badge variant="success">Ready</sub-badge></sub-flex>
              </sub-list-item>
              <sub-list-item>
                <sub-stack gap="1">
                  <sub-text strong>Fix the invoice totals rounding</sub-text>
                  <sub-text tone="muted" size="sm">main · 9b81e07 · Alan Turing</sub-text>
                </sub-stack>
                <sub-flex slot="end" align="center" gap="4"><sub-text tone="muted" size="sm">3 h ago</sub-text><sub-badge variant="success">Ready</sub-badge></sub-flex>
              </sub-list-item>
              <sub-list-item>
                <sub-stack gap="1">
                  <sub-text strong>Upgrade the database driver</sub-text>
                  <sub-text tone="muted" size="sm">deps/db · 31d6a52 · Grace Hopper</sub-text>
                </sub-stack>
                <sub-flex slot="end" align="center" gap="4"><sub-text tone="muted" size="sm">Yesterday</sub-text><sub-badge variant="danger">Failed</sub-badge></sub-flex>
              </sub-list-item>
            </sub-list>
          </sub-card>
        </sub-stack>
      </sub-tab-panel>
      <sub-tab-panel label="Deployments">
        <sub-text>142 deployments this month, 98.6% of them healthy on the first try. The latest finished in 48 seconds.</sub-text>
      </sub-tab-panel>
      <sub-tab-panel label="Settings">
        <sub-descriptions heading="Project" level="4">
          <sub-desc label="Domain">atlas.acme.app</sub-desc>
          <sub-desc label="Region">Frankfurt (eu-central)</sub-desc>
          <sub-desc label="Framework">Vite</sub-desc>
          <sub-desc label="Node.js">22.x</sub-desc>
        </sub-descriptions>
      </sub-tab-panel>
    </sub-tabs>
  </sub-stack>

  <sub-command id="search" label="Search Acme" placeholder="Search projects, pages and commands…" shortcut="mod+k">
    <sub-option href="#atlas" group="Projects" description="Production">Atlas</sub-option>
    <sub-option href="#billing-api" group="Projects" description="Preview">Billing API</sub-option>
    <sub-option value="deploy" group="Commands">Deploy Atlas</sub-option>
    <sub-option value="invite" group="Commands">Invite people</sub-option>
    <sub-option href="#docs-domains" group="Documentation" description="Point your own domain at a project">Custom domains</sub-option>
  </sub-command>
</sub-layout>
`,
  tokens: ["shell", "nav-menu", "tabs", "button"],
  keyboard: [
    ["Tab", "Brand, each link, the Products group, search, notifications, account, then the page"],
    ["Enter, Space", "Open the Products group or the account menu"],
    ["Ctrl+K, ⌘K", "Open the command palette"],
    ["Esc", "Close the open group (focus goes back to its button) or the command palette"],
    ["Arrow keys", "Move inside the account menu and between tabs"],
  ],
  setup(preview, log) {
    const nav = preview.querySelector('sub-nav-menu')
    // A real app routes these links (configure({ navigate }) or this event); here they mark themselves current
    nav?.addEventListener('sub-navigate', (event) => {
      event.preventDefault()
      const { href } = (event as CustomEvent<{ href: string }>).detail
      for (const a of nav.querySelectorAll('a')) a.removeAttribute('aria-current')
      const link = nav.querySelector(`a[href="${href}"]`)
      link?.setAttribute('aria-current', 'page')
      log(`Navigated to ${link?.textContent}`)
    })
    const search = preview.querySelector<HTMLElementTagNameMap['sub-command']>('#search')
    search?.addEventListener('sub-select', (event) => log(`Command: ${(event as CustomEvent<{ label: string }>).detail.label}`))
    search?.addEventListener('sub-navigate', (event) => {
      event.preventDefault()
      log(`Go to ${(event as CustomEvent<{ href: string }>).detail.href}`)
    })
    preview.querySelector('#open-search')?.addEventListener('click', () => {
      search?.show()
      log('Search opened: a command palette (also Ctrl+K / ⌘K); Esc closes it')
    })
    const deploy = preview.querySelector<HTMLElementTagNameMap['sub-button']>('#deploy')
    deploy?.addEventListener('click', () => {
      deploy.loading = true
      setTimeout(() => {
        deploy.loading = false
        log('Deployment started')
      }, 900)
    })
    preview.querySelector('#share')?.addEventListener('click', () => log('Share: copy a link or invite people'))
    preview.querySelector('sub-dropdown')?.addEventListener('sub-select', (event) => log(`Account: ${(event as CustomEvent<{ value: string }>).detail.value}`))
  },
} satisfies Demo
