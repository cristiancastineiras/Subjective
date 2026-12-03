import { html } from 'lit'
import { defineAvatar } from '@sub/core/avatar'
import { defineBadge } from '@sub/core/badge'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineDropdown } from '@sub/core/dropdown'
import { defineFlex } from '@sub/core/flex'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineIconButton } from '@sub/core/icon-button'
import { defineLayout } from '@sub/core/layout'
import { defineLink } from '@sub/core/link'
import { defineMenu } from '@sub/core/menu'
import { defineNavMenu } from '@sub/core/nav-menu'
import { defineProgress } from '@sub/core/progress'
import { defineSegmented } from '@sub/core/segmented'
import { defineShell } from '@sub/core/shell'
import { defineSparkline } from '@sub/core/sparkline'
import { defineStatistic } from '@sub/core/statistic'
import { defineTable } from '@sub/core/table'
import { defineText } from '@sub/core/text'
import { defineToaster } from '@sub/core/toast'
import type { Demo } from '../demo'

type Range = '7d' | '30d' | '90d'
type Trend = 'up' | 'down' | 'flat'
// the change vs the previous period of the same length (the page subtitle says so once, for every figure)
const FIGURES: Record<Range, Array<[value: string, trend: Trend, text: string]>> = {
  '7d': [['12480', 'up', '+8.2%'], ['11930', 'up', '+7.4%'], ['86', 'up', '+14 customers'], ['3.4', 'flat', 'No change']],
  '30d': [['48200', 'up', '+12.1%'], ['45910', 'up', '+11.3%'], ['312', 'down', '−4.0%'], ['3.1', 'down', '−0.2 points']],
  '90d': [['139700', 'up', '+21.0%'], ['133050', 'up', '+19.2%'], ['1104', 'up', '+9.1%'], ['3.3', 'up', '+0.3 points']],
}
// weekly (7 days: daily) series behind each figure, for its sparkline
const SERIES: Record<Range, number[][]> = {
  '7d': [[1610, 1720, 1680, 1790, 1850, 1900, 1930], [1540, 1650, 1610, 1720, 1770, 1810, 1830], [9, 11, 12, 13, 12, 14, 15], [3.3, 3.4, 3.3, 3.5, 3.4, 3.4, 3.4]],
  '30d': [[9800, 10400, 11900, 11600, 12480], [9300, 9900, 11200, 11100, 11930], [88, 84, 79, 75, 71], [3.4, 3.3, 3.2, 3.2, 3.1]],
  '90d': [[31200, 33400, 32800, 35100, 36900, 36100, 39800, 41200, 40100, 43900, 46200, 48200], [29800, 31900, 31300, 33500, 35200, 34400, 37900, 39300, 38200, 41800, 44000, 45910], [71, 76, 80, 84, 83, 89, 92, 95, 97, 101, 104, 108], [3.0, 3.1, 3.0, 3.2, 3.2, 3.3, 3.2, 3.3, 3.4, 3.3, 3.3, 3.3]],
}

const PAYMENTS = [
  { id: 'py_1', customer: 'Ana Ruiz', email: 'ana@northwind.es', amount: 129, method: 'Visa', last4: '4242', status: 'Succeeded', tone: 'success', date: '2026-11-28T14:32' },
  { id: 'py_2', customer: 'Luis Gil', email: 'luis@contoso.fr', amount: 49, method: 'Mastercard', last4: '4444', status: 'Refunded', tone: 'neutral', date: '2026-11-28T09:05' },
  { id: 'py_3', customer: 'Mei Chen', email: 'mei@fabrikam.de', amount: 980, method: 'SEPA', last4: '3000', status: 'Succeeded', tone: 'success', date: '2026-11-27T18:47' },
  { id: 'py_4', customer: 'Omar Said', email: 'omar@tailspin.pt', amount: 49, method: 'Visa', last4: '0341', status: 'Failed', tone: 'danger', date: '2026-11-27T11:20' },
  { id: 'py_5', customer: 'Sara Lind', email: 'sara@woodgrove.se', amount: 320, method: 'Amex', last4: '8431', status: 'Pending', tone: 'warning', date: '2026-11-26T16:02' },
]

export default {
  id: "example-dashboard",
  title: "Payments overview",
  group: "Examples",
  description: "A payments dashboard in a real app shell: sidebar navigation with icons, a header with search, notifications and the account, key figures that follow the date range, the monthly goal, the next payout and a sortable table of recent payments.",
  define: () => {
    defineShell()
    defineLayout()
    defineFlex()
    defineGrid()
    defineHeading()
    defineText()
    defineLink()
    defineNavMenu()
    defineIconButton()
    defineDropdown()
    defineSegmented()
    defineButton()
    defineMenu()
    defineStatistic()
    defineSparkline()
    defineCard()
    defineTable()
    defineAvatar()
    defineBadge()
    defineProgress()
    defineToaster()
  },
  html: `
<sub-layout embedded sider-open class="wide" style="border: var(--sub-border-width-thin) solid var(--sub-color-border-subtle); border-radius: var(--sub-surface-radius); overflow: clip; --sub-shell-sider-width: 15rem; --sub-shell-padding: var(--sub-space-6)">
  <sub-flex slot="header" justify="between" align="center" gap="4" wrap style="flex: 1">
    <sub-button variant="tertiary" href="#home" style="flex: none; --sub-button-tertiary-color: var(--sub-color-text); --sub-button-font-size: var(--sub-text-lg)">
      <svg slot="icon-start" aria-hidden="true" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="currentColor"/><path d="M12 5l6 10.5H6z" style="fill: var(--sub-color-surface)"/></svg>
      Acme
    </sub-button>
    <sub-flex align="center" gap="2">
      <sub-icon-button icon="notifications" label="Notifications" badge="" badge-label="2 unread"></sub-icon-button>
      <sub-dropdown label="Ada Lovelace" variant="tertiary">
        <sub-avatar slot="start" name="Ada Lovelace" size="sm" decorative></sub-avatar>
        <sub-option value="profile">Profile</sub-option>
        <sub-option value="team">Team and billing</sub-option>
        <sub-option value="sign-out">Sign out</sub-option>
      </sub-dropdown>
    </sub-flex>
  </sub-flex>

  <sub-nav-menu slot="sider" label="Dashboard">
    <a href="#home" data-icon="home">Home</a>
    <a href="#payments" data-icon="payments" aria-current="page">Payments</a>
    <a href="#customers" data-icon="group">Customers</a>
    <a href="#products" data-icon="inventory_2">Products</a>
    <sub-nav-group label="Reports" data-icon="bar_chart"><a href="#revenue">Revenue</a><a href="#disputes">Disputes</a><a href="#tax">Tax</a></sub-nav-group>
    <a href="#settings" data-icon="settings">Settings</a>
  </sub-nav-menu>

  <sub-stack gap="6">
    <sub-flex justify="between" align="end" gap="4" wrap>
      <sub-stack gap="1">
        <sub-heading level="3" size="3">Payments</sub-heading>
        <sub-text tone="muted">All payment methods, in EUR. Changes compare with the previous period.</sub-text>
      </sub-stack>
      <sub-flex align="end" gap="2" wrap>
        <sub-segmented name="range" label="Period" value="30d" no-indicator>
          <sub-option value="7d">7 days</sub-option>
          <sub-option value="30d">30 days</sub-option>
          <sub-option value="90d">90 days</sub-option>
        </sub-segmented>
        <sub-button variant="secondary" icon="download" id="export">Export CSV</sub-button>
        <sub-menu label="More actions" icon-only>
          <sub-option value="schedule">Schedule a report</sub-option>
          <sub-option value="share">Share dashboard</sub-option>
        </sub-menu>
      </sub-flex>
    </sub-flex>

    <sub-grid style="--sub-grid-min: 10rem" id="figures">
      <sub-card><sub-stack gap="3"><sub-statistic label="Gross volume" prefix="€"></sub-statistic><sub-sparkline label="Gross volume over the period, in euros" area></sub-sparkline></sub-stack></sub-card>
      <sub-card><sub-stack gap="3"><sub-statistic label="Net revenue" prefix="€"></sub-statistic><sub-sparkline label="Net revenue over the period, in euros" area></sub-sparkline></sub-stack></sub-card>
      <sub-card><sub-stack gap="3"><sub-statistic label="New customers"></sub-statistic><sub-sparkline label="New customers over the period" area></sub-sparkline></sub-stack></sub-card>
      <sub-card><sub-stack gap="3"><sub-statistic label="Conversion rate" suffix="%" raw></sub-statistic><sub-sparkline label="Conversion rate over the period, in percent" area></sub-sparkline></sub-stack></sub-card>
    </sub-grid>

    <sub-grid style="--sub-grid-min: 20rem">
      <sub-card heading="Monthly goal" level="4">
        <sub-text slot="extra" tone="muted" size="sm">November</sub-text>
        <sub-stack gap="3">
          <sub-progress label="€48,200 of €60,000" value="80" show-value></sub-progress>
          <sub-text tone="muted" size="sm">€11,800 to go, with 3 days left this month.</sub-text>
        </sub-stack>
      </sub-card>
      <sub-card heading="Next payout" level="4">
        <sub-badge slot="extra" variant="info">In transit</sub-badge>
        <sub-stack gap="1">
          <sub-text size="xl" strong>€9,420.00</sub-text>
          <sub-text tone="muted" size="sm">Expected on 2 December in the account ending 4417.</sub-text>
        </sub-stack>
        <sub-link slot="footer" href="#payouts">View all payouts</sub-link>
      </sub-card>
    </sub-grid>

    <sub-table caption="Recent payments" id="payments"></sub-table>
  </sub-stack>
  <sub-toaster></sub-toaster>
</sub-layout>
`,
  tokens: ["shell", "nav-menu", "statistic", "table", "card"],
  keyboard: [
    ["Tab", "Header, sidebar links, then the page: period, export, more actions, the table's sort buttons"],
    ["Arrow keys", "Change the period; every figure follows"],
    ["Enter, Space", "Open the Reports group, the account menu or sort the payments by a column"],
  ],
  setup(preview, log) {
    const range = preview.querySelector<HTMLElement & { value: string }>('sub-segmented[name="range"]')
    const table = preview.querySelector<HTMLElementTagNameMap['sub-table']>('#payments')
    const toaster = preview.querySelector<HTMLElementTagNameMap['sub-toaster']>('sub-toaster')
    const figures = [...preview.querySelectorAll<HTMLElementTagNameMap['sub-statistic']>('#figures sub-statistic')]
    const lines = [...preview.querySelectorAll<HTMLElementTagNameMap['sub-sparkline']>('#figures sub-sparkline')]
    if (!range || !table || !toaster) return

    const show = (value: Range) => {
      FIGURES[value].forEach(([v, trend, text], i) => {
        const figure = figures[i]
        if (!figure) return
        figure.value = v
        figure.trend = trend
        figure.trendText = text
        const line = lines[i]
        if (line) line.data = SERIES[value][i]
      })
    }
    show('30d')
    range.addEventListener('change', () => {
      show(range.value as Range)
      log(`Period: ${range.value}`)
    })

    const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
    const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    table.columns = [
      {
        key: 'customer',
        label: 'Customer',
        sortable: true,
        render: (r) =>
          html`<sub-flex align="center" gap="3"
            ><sub-avatar name=${String(r.customer)} size="sm" decorative></sub-avatar
            ><span><strong>${String(r.customer)}</strong><br /><span style="color: var(--sub-color-muted)">${String(r.email)}</span></span></sub-flex
          >`,
      },
      { key: 'amount', label: 'Amount', sortable: true, align: 'end', render: (r) => html`<strong>${money.format(Number(r.amount))}</strong>` },
      // the dots are for the eye; a screen reader hears "Visa 4242"
      { key: 'method', label: 'Payment method', render: (r) => html`<span style="white-space: nowrap">${String(r.method)} <span aria-hidden="true">••••</span> ${String(r.last4)}</span>` },
      { key: 'status', label: 'Status', sortable: true, render: (r) => html`<sub-badge variant=${String(r.tone)}>${String(r.status)}</sub-badge>` },
      { key: 'date', label: 'Date', sortable: true, render: (r) => html`<span style="white-space: nowrap">${when.format(new Date(String(r.date)))}</span>` },
    ]
    table.rows = PAYMENTS

    preview.querySelector('#export')?.addEventListener('click', () => {
      toaster.show({ message: `Exported ${PAYMENTS.length} payments (${range.value}) to payments.csv`, variant: 'success' })
      log('Export confirmed in a polite toast')
    })
    preview.querySelector('sub-menu')?.addEventListener('sub-select', (event) => log(`Menu: ${(event as CustomEvent<{ value: string }>).detail.value}`))
    preview.querySelector('sub-dropdown')?.addEventListener('sub-select', (event) => log(`Account: ${(event as CustomEvent<{ value: string }>).detail.value}`))
    // A real app routes these links (configure({ navigate }) or this event); here they mark themselves current
    const nav = preview.querySelector('sub-nav-menu')
    nav?.addEventListener('sub-navigate', (event) => {
      event.preventDefault()
      const { href } = (event as CustomEvent<{ href: string }>).detail
      for (const a of nav.querySelectorAll('a')) a.toggleAttribute('aria-current', a.getAttribute('href') === href)
      nav.querySelector(`a[href="${href}"]`)?.setAttribute('aria-current', 'page')
      log(`Navigated to ${nav.querySelector(`a[href="${href}"]`)?.textContent}`)
    })
  },
} satisfies Demo
