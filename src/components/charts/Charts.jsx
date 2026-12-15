import { useState } from 'react'
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Table2 } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { prefersReducedMotion, useInView } from '../../hooks/useMotion'
import { STATUS_COLORS, STATUS_ORDER } from './analytics'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)
ChartJS.defaults.font.family = '"Inter Variable", system-ui, sans-serif'

// Chart chrome per theme: recessive hairline grid, secondary-ink text, card surface for gaps.
const THEMES = {
  light: { text: '#526078', grid: '#e7e5e4', surface: '#ffffff', accent: '#0284c7', tooltipBg: '#1c1917' },
  dark: { text: '#b1c0d6', grid: '#292524', surface: '#1c1917', accent: '#38bdf8', tooltipBg: '#0c0a09' },
}

function useChartTheme() {
  const { theme } = useTheme()
  return { mode: theme, ...THEMES[theme] }
}

function baseOptions(colors) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    // Each chart draws itself once, when it scrolls into view (see ChartCard).
    animation: prefersReducedMotion() ? false : { duration: 800, easing: 'easeOutQuart' },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: colors.tooltipBg,
        padding: 10,
        cornerRadius: 8,
        titleFont: { weight: '600' },
        boxPadding: 4,
      },
    },
  }
}

const axisText = (colors) => ({ color: colors.text, font: { size: 11 } })

// Card wrapper with a "Show table" toggle so every chart has a text alternative.
// The chart itself is only mounted once the card is on screen, so its drawing animation plays where
// it can be seen instead of out of sight below the fold. The box keeps its height meanwhile.
export function ChartCard({ title, subtitle, table, height = 260, children, footer }) {
  const [showTable, setShowTable] = useState(false)
  const [watch, seen] = useInView()
  return (
    <section className="ui-panel tw:h-full">
      <div className="ui-panel-body tw:p-6 tw:flex tw:flex-col">
        <div className="tw:flex tw:flex-wrap tw:items-start tw:justify-between tw:gap-2 tw:mb-4">
          <div>
            <h2 className="tw:text-[1rem] tw:font-semibold tw:mb-0">{title}</h2>
            {subtitle && <p className="text-xs tw:text-muted tw:mb-0">{subtitle}</p>}
          </div>
          {table && (
            <button type="button" className="ui-button ui-button-link ui-button-small tw:p-0 tw:no-underline tw:whitespace-nowrap" onClick={() => setShowTable((value) => !value)} aria-pressed={showTable}>
              <Table2 size={14} aria-hidden="true" />
              {showTable ? 'Show chart' : 'Show table'}
            </button>
          )}
        </div>
        {showTable ? (
          <div className="ui-table-scroll">{table}</div>
        ) : (
          <div ref={watch} className="tw:relative tw:grow tw:min-w-0 tw:[contain:inline-size] tw:[&>canvas]:max-w-full" style={{ height, minHeight: height }}>
            {seen && children}
          </div>
        )}
        {footer}
      </div>
    </section>
  )
}

function StatusLegend({ colors, totals }) {
  return (
    <ul className="tw:list-none tw:pl-0 tw:flex tw:flex-wrap tw:gap-x-4 tw:gap-y-1 ui-small tw:mb-0 tw:mt-4">
      {STATUS_ORDER.map((status) => (
        <li key={status} className="tw:flex tw:items-center tw:gap-2">
          <span className="tw:rounded-sm" style={{ width: 10, height: 10, backgroundColor: colors[status] }} aria-hidden="true" />
          <span className="tw:text-muted">{status}</span>
          {totals && <strong>{totals[status]}</strong>}
        </li>
      ))}
    </ul>
  )
}

export function RequestsByMonthChart({ months, perMonth }) {
  const colors = useChartTheme()
  const statusColors = STATUS_COLORS[colors.mode]
  const data = {
    labels: months.map((month) => month.label),
    datasets: STATUS_ORDER.map((status) => ({
      label: status,
      data: perMonth[status],
      backgroundColor: statusColors[status],
      borderColor: colors.surface,
      borderWidth: { top: 2 },
      borderSkipped: 'start',
      borderRadius: 3,
      maxBarThickness: 24,
      stack: 'requests',
    })),
  }
  const options = {
    ...baseOptions(colors),
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: axisText(colors) },
      y: { stacked: true, beginAtZero: true, ticks: { ...axisText(colors), precision: 0 }, grid: { color: colors.grid, lineWidth: 1 }, border: { display: false } },
    },
  }
  const table = (
    <table className="ui-table ui-table-compact ui-small tw:mb-0">
      <thead>
        <tr>
          <th scope="col">Month</th>
          {STATUS_ORDER.map((status) => (
            <th key={status} scope="col" className="tw:text-end">
              {status}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {months.map((month, index) => (
          <tr key={month.key}>
            <th scope="row" className="tw:font-normal">
              {month.label}
            </th>
            {STATUS_ORDER.map((status) => (
              <td key={status} className="tw:text-end">
                {perMonth[status][index]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <ChartCard title="Reservation requests per month" subtitle="Last 6 months, by status" table={table} footer={<StatusLegend colors={statusColors} />}>
      <Bar data={data} options={options} aria-label="Stacked column chart of reservation requests per month by status" role="img" />
    </ChartCard>
  )
}

export function StatusBreakdownChart({ totals }) {
  const colors = useChartTheme()
  const statusColors = STATUS_COLORS[colors.mode]
  const total = STATUS_ORDER.reduce((sum, status) => sum + totals[status], 0)
  const data = {
    labels: STATUS_ORDER,
    datasets: [
      {
        data: STATUS_ORDER.map((status) => totals[status]),
        backgroundColor: STATUS_ORDER.map((status) => statusColors[status]),
        borderColor: colors.surface,
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  }
  const options = { ...baseOptions(colors), cutout: '68%' }
  const table = (
    <table className="ui-table ui-table-compact ui-small tw:mb-0">
      <tbody>
        {STATUS_ORDER.map((status) => (
          <tr key={status}>
            <th scope="row" className="tw:font-normal">
              {status}
            </th>
            <td className="tw:text-end">{totals[status]}</td>
            <td className="tw:text-end tw:text-muted">{total ? Math.round((totals[status] / total) * 100) : 0}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <ChartCard title="Request status" subtitle="All requests so far" table={table} height={200} footer={<StatusLegend colors={statusColors} totals={totals} />}>
      <Doughnut data={data} options={options} aria-label="Doughnut chart of reservation requests by status" role="img" />
      <div className="tw:absolute tw:top-1/2 tw:start-1/2 tw:-translate-x-1/2 tw:-translate-y-1/2 tw:text-center tw:pointer-events-none">
        <p className="tw:text-[min(1.75rem,1.3rem+0.6vw)] tw:font-bold tw:leading-none tw:mb-0">{total}</p>
        <p className="text-xs tw:text-muted tw:mb-0">requests</p>
      </div>
    </ChartCard>
  )
}

// One measure per chart, as horizontal bars (names are long, so they read better on the y-axis).
export function ListingBarChart({ title, subtitle, rows, valueLabel, max, format = (value) => value }) {
  const colors = useChartTheme()
  const data = {
    labels: rows.map((row) => row.label),
    datasets: [
      {
        label: valueLabel,
        data: rows.map((row) => row.value),
        backgroundColor: colors.accent,
        borderRadius: 4,
        borderSkipped: 'start',
        maxBarThickness: 22,
      },
    ],
  }
  const options = {
    ...baseOptions(colors),
    indexAxis: 'y',
    plugins: {
      ...baseOptions(colors).plugins,
      tooltip: { ...baseOptions(colors).plugins.tooltip, callbacks: { label: (item) => ` ${valueLabel}: ${format(item.raw)}` } },
    },
    scales: {
      x: { beginAtZero: true, max, ticks: { ...axisText(colors), precision: 0, maxTicksLimit: 6, maxRotation: 0, callback: (value) => format(value) }, grid: { color: colors.grid, lineWidth: 1 }, border: { display: false } },
      y: { grid: { display: false }, border: { display: false }, ticks: { ...axisText(colors), color: colors.text, autoSkip: false } },
    },
  }
  const table = (
    <table className="ui-table ui-table-compact ui-small tw:mb-0">
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row" className="tw:font-normal">
              {row.label}
            </th>
            <td className="tw:text-end">{format(row.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <ChartCard title={title} subtitle={subtitle} table={table} height={Math.max(160, rows.length * 44)}>
      <Bar data={data} options={options} aria-label={`Bar chart: ${title}`} role="img" />
    </ChartCard>
  )
}
