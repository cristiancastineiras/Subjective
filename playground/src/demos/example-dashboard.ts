import { html } from 'lit'
import { defineBadge } from '@sub/core/badge'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineFlex } from '@sub/core/flex'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineLayout } from '@sub/core/layout'
import { defineMenu } from '@sub/core/menu'
import { defineProgress } from '@sub/core/progress'
import { defineSegmented } from '@sub/core/segmented'
import { defineStatistic } from '@sub/core/statistic'
import { defineTable } from '@sub/core/table'
import { defineText } from '@sub/core/text'
import { defineToaster } from '@sub/core/toast'
import type { Demo } from '../demo'

type Range = '7d' | '30d' | '90d'
const FIGURES: Record<Range, Array<[value: string, trend: 'up' | 'down' | 'flat', text: string]>> = {
  '7d': [['12480', 'up', '8% vs the previous 7 days'], ['11930', 'up', '7% vs the previous 7 days'], ['86', 'up', '14 more than the previous 7 days'], ['3.4', 'flat', 'no change']],
  '30d': [['48200', 'up', '12% vs the previous 30 days'], ['45910', 'up', '11% vs the previous 30 days'], ['312', 'down', '4% fewer than the previous 30 days'], ['3.1', 'down', '0.2 points less']],
  '90d': [['139700', 'up', '21% vs the previous 90 days'], ['133050', 'up', '19% vs the previous 90 days'], ['1104', 'up', '9% vs the previous 90 days'], ['3.3', 'up', '0.3 points more']],
}
const PAYMENTS = [
  { id: 'py_1', customer: 'Ana Ruiz', email: 'ana@northwind.es', amount: 129, status: 'Succeeded', tone: 'success', date: '2026-11-28' },
  { id: 'py_2', customer: 'Luis Gil', email: 'luis@contoso.fr', amount: 49, status: 'Refunded', tone: 'neutral', date: '2026-11-28' },
  { id: 'py_3', customer: 'Mei Chen', email: 'mei@fabrikam.de', amount: 980, status: 'Succeeded', tone: 'success', date: '2026-11-27' },
  { id: 'py_4', customer: 'Omar Said', email: 'omar@tailspin.pt', amount: 49, status: 'Failed', tone: 'danger', date: '2026-11-27' },
  { id: 'py_5', customer: 'Sara Lind', email: 'sara@woodgrove.se', amount: 320, status: 'Pending', tone: 'warning', date: '2026-11-26' },
]

export default {
  id: "example-dashboard",
  title: "Payments overview",
  group: "Examples",
  description: "A payments dashboard: a date range that updates every figure, key figures whose trend is arrow and words, a sortable table of recent payments with readable statuses, a monthly goal and an export that confirms itself.",
  define: () => {
    defineLayout()
    defineFlex()
    defineGrid()
    defineHeading()
    defineText()
    defineSegmented()
    defineButton()
    defineMenu()
    defineStatistic()
    defineCard()
    defineTable()
    defineBadge()
    defineProgress()
    defineToaster()
  },
  html: `
<sub-stack gap="6" class="wide">
  <sub-flex justify="between" align="end" gap="4" wrap>
    <sub-stack gap="1">
      <sub-heading level="3" size="3">Sales</sub-heading>
      <sub-text tone="muted">Acme Pro · all payment methods · EUR</sub-text>
    </sub-stack>
    <sub-flex align="end" gap="3" wrap>
      <sub-segmented name="range" label="Period" value="30d" no-indicator>
        <sub-option value="7d">7 days</sub-option>
        <sub-option value="30d">30 days</sub-option>
        <sub-option value="90d">90 days</sub-option>
      </sub-segmented>
      <sub-button variant="secondary" id="export">Export CSV</sub-button>
      <sub-menu label="More actions" icon-only>
        <sub-option value="schedule">Schedule a report</sub-option>
        <sub-option value="share">Share dashboard</sub-option>
      </sub-menu>
    </sub-flex>
  </sub-flex>

  <sub-grid style="--sub-grid-min: 12rem" id="figures">
    <sub-statistic label="Gross volume" prefix="EUR "></sub-statistic>
    <sub-statistic label="Net revenue" prefix="EUR "></sub-statistic>
    <sub-statistic label="New customers"></sub-statistic>
    <sub-statistic label="Conversion" suffix="%" raw></sub-statistic>
  </sub-grid>

  <sub-grid style="--sub-grid-min: 18rem">
    <sub-card heading="Monthly goal" level="4">
      <sub-stack gap="3">
        <sub-progress label="EUR 48,200 of EUR 60,000" value="80" show-value></sub-progress>
        <sub-text tone="muted" size="sm">EUR 11,800 to go, 3 days left in November.</sub-text>
      </sub-stack>
    </sub-card>
    <sub-card heading="Payouts" level="4">
      <sub-stack gap="2">
        <sub-text size="lg" strong>EUR 9,420.00</sub-text>
        <sub-text tone="muted" size="sm">On its way to your bank account, expected on 2 December.</sub-text>
      </sub-stack>
    </sub-card>
  </sub-grid>

  <sub-table caption="Recent payments" id="payments" striped></sub-table>
  <sub-toaster></sub-toaster>
</sub-stack>
`,
  tokens: ["statistic", "table", "card", "segmented"],
  keyboard: [
    ["Arrow keys", "Change the period; every figure follows"],
    ["Enter, Space", "Sort the payments by a column"],
  ],
  setup(preview, log) {
    const range = preview.querySelector<HTMLElement & { value: string }>('sub-segmented[name="range"]')
    const table = preview.querySelector<HTMLElementTagNameMap['sub-table']>('#payments')
    const toaster = preview.querySelector<HTMLElementTagNameMap['sub-toaster']>('sub-toaster')
    const figures = [...preview.querySelectorAll<HTMLElementTagNameMap['sub-statistic']>('#figures sub-statistic')]
    if (!range || !table || !toaster) return

    const show = (value: Range) => {
      FIGURES[value].forEach(([v, trend, text], i) => {
        const figure = figures[i]
        if (!figure) return
        figure.value = v
        figure.trend = trend
        figure.trendText = text
      })
    }
    show('30d')
    range.addEventListener('change', () => {
      show(range.value as Range)
      log(`Period: ${range.value}`)
    })

    const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' })
    table.columns = [
      { key: 'customer', label: 'Customer', sortable: true, render: (r) => html`<strong>${String(r.customer)}</strong><br><span>${String(r.email)}</span>` },
      { key: 'amount', label: 'Amount', sortable: true, align: 'end', render: (r) => money.format(Number(r.amount)) },
      { key: 'status', label: 'Status', sortable: true, render: (r) => html`<sub-badge variant=${String(r.tone)}>${String(r.status)}</sub-badge>` },
      { key: 'date', label: 'Date', sortable: true },
    ]
    table.rows = PAYMENTS

    preview.querySelector('#export')?.addEventListener('click', () => {
      toaster.show({ message: `Exported ${PAYMENTS.length} payments (${range.value}) to payments.csv`, variant: 'success' })
      log('Export confirmed in a polite toast')
    })
    preview.querySelector('sub-menu')?.addEventListener('sub-select', (event) => log(`Menu: ${(event as CustomEvent<{ value: string }>).detail.value}`))
  },
} satisfies Demo
