import { defineCard } from '@sub/core/card'
import { defineGrid } from '@sub/core/grid'
import { defineLayout } from '@sub/core/layout'
import { defineSparkline } from '@sub/core/sparkline'
import { defineStatistic } from '@sub/core/statistic'
import type { Demo } from '../demo'

export default {
  id: "sparkline",
  title: "Sparkline",
  group: "Data",
  description: "A word-sized trend line next to a figure. It is an image named with the trend in words (first and last value, lowest and highest), so nobody gets just \"graphic\".",
  define: () => {
    defineLayout()
    defineGrid()
    defineCard()
    defineStatistic()
    defineSparkline()
  },
  html: `
<sub-grid class="wide" style="--sub-grid-min: 14rem">
  <sub-card>
    <sub-stack gap="3">
      <sub-statistic label="Gross volume" prefix="€" value="48200" trend="up" trend-text="+12.1%"></sub-statistic>
      <sub-sparkline label="Gross volume, last 12 weeks, in euros" values="31200 33400 32800 35100 36900 36100 39800 41200 40100 43900 46200 48200" area></sub-sparkline>
    </sub-stack>
  </sub-card>
  <sub-card>
    <sub-stack gap="3">
      <sub-statistic label="Refunds" value="42" trend="down" trend-text="−18%"></sub-statistic>
      <sub-sparkline label="Refunds, last 12 weeks" values="61 58 63 55 52 57 49 50 46 44 47 42"></sub-sparkline>
    </sub-stack>
  </sub-card>
  <sub-card>
    <sub-stack gap="3">
      <sub-statistic label="Uptime" value="99.98" suffix="%" raw trend="flat" trend-text="Within target"></sub-statistic>
      <sub-sparkline label="Uptime, last 12 weeks" summary="steady between 99.95% and 100%" min="99" max="100" values="99.99 100 99.98 99.97 100 99.99 99.95 99.98 100 99.99 99.98 99.98"></sub-sparkline>
    </sub-stack>
  </sub-card>
</sub-grid>
`,
  tokens: ["sparkline"],
  props: { selector: 'sub-sparkline', controls: [{ name: 'area', type: 'boolean' }] },
} satisfies Demo
