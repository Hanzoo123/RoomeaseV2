import { useState } from 'react'
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { ChartColumn, Table2 } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { prefersReducedMotion } from '../../hooks/useMotion'
import { STATUS_COLORS, STATUS_ORDER } from './analytics'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip)
ChartJS.defaults.font.family = '"Inter Variable", system-ui, sans-serif'

const THEMES = {
  light: { text: '#626874', grid: '#e7e4dc', surface: '#fffefa' },
  dark: { text: '#b4bbca', grid: '#343d4e', surface: '#191f2c' },
}

function baseOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: prefersReducedMotion() ? false : { duration: 420, easing: 'easeOutQuart' },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#101520', padding: 12, cornerRadius: 10, boxPadding: 6, usePointStyle: true },
    },
  }
}

function ChartCard({ title, subtitle, table, children, footer, dark = false }) {
  const [showTable, setShowTable] = useState(false)
  const Icon = showTable ? ChartColumn : Table2
  return (
    <section className={`report-card ${dark ? 'overview-dark' : 'overview-panel'}`} aria-label={title}>
      <div className="report-heading">
        <div>
          <h2 className="overview-title">{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button type="button" onClick={() => setShowTable(!showTable)} aria-pressed={showTable}>
          <Icon size={15} aria-hidden="true" />
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>
      {showTable ? (
        <div className="ui-table-scroll" tabIndex={0} role="region" aria-label={title + ' data'}>{table}</div>
      ) : (
        <>{children}{footer}</>
      )}
    </section>
  )
}

function StatusLegend({ colors, totals }) {
  return (
    <ul className="report-legend">
      {STATUS_ORDER.map((status) => (
        <li key={status}>
          <span style={{ backgroundColor: colors[status] }} aria-hidden="true" />
          {status}
          {totals && <b>{totals[status]}</b>}
        </li>
      ))}
    </ul>
  )
}

export function RequestsChart({ series, daily }) {
  const { theme } = useTheme()
  const colors = THEMES[theme]
  const statusColors = STATUS_COLORS[theme]
  const data = {
    labels: series.map((point) => point.label),
    datasets: STATUS_ORDER.map((status) => ({
      label: status,
      data: series.map(({ statuses }) => statuses[status]),
      backgroundColor: statusColors[status],
      borderColor: colors.surface,
      borderWidth: { top: 2 },
      borderSkipped: 'start',
      borderRadius: 5,
      maxBarThickness: 34,
      stack: 'requests',
    })),
  }
  const options = {
    ...baseOptions(),
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: colors.text, maxRotation: 0, maxTicksLimit: daily ? 7 : 12 } },
      y: { stacked: true, beginAtZero: true, ticks: { color: colors.text, precision: 0 }, grid: { color: colors.grid }, border: { display: false } },
    },
  }
  const table = (
    <table className="ui-table ui-table-compact">
      <thead>
        <tr>
          <th scope="col">{daily ? 'Date' : 'Month'}</th>
          {STATUS_ORDER.map((status) => <th key={status} scope="col">{status}</th>)}
        </tr>
      </thead>
      <tbody>
        {series.map(({ key, statuses }) => (
          <tr key={key}>
            <th scope="row">{key}</th>
            {STATUS_ORDER.map((status) => <td key={status}>{statuses[status]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <ChartCard title="Reservation requests" subtitle={daily ? 'Daily submissions by current status' : 'Monthly submissions by current status'}
      table={table} footer={<StatusLegend colors={statusColors} />}>
      <div className="report-canvas">
        <Bar data={data} options={options} aria-label="Reservation requests by period and status" role="img" />
      </div>
    </ChartCard>
  )
}

export function StatusBreakdownChart({ series }) {
  const totals = Object.fromEntries(STATUS_ORDER.map((status) => [
    status, series.reduce((sum, point) => sum + point.statuses[status], 0),
  ]))
  const total = series.reduce((sum, row) => row.count + sum, 0)
  const data = {
    labels: STATUS_ORDER,
    datasets: [{
      data: STATUS_ORDER.map((status) => totals[status]),
      backgroundColor: STATUS_ORDER.map((status) => STATUS_COLORS.dark[status]),
      borderColor: '#1c2333',
      borderWidth: 3,
      hoverOffset: 4,
    }],
  }
  const table = (
    <table className="ui-table ui-table-compact">
      <thead><tr><th scope="col">Status</th><th scope="col">Count</th><th scope="col">Share</th></tr></thead>
      <tbody>
        {STATUS_ORDER.map((status) => (
          <tr key={status}>
            <th scope="row">{status}</th>
            <td>{totals[status]}</td>
            <td>{total ? Math.round((totals[status] / total) * 100) + '%' : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <ChartCard title="Request status" subtitle="Selected period" table={table} dark
      footer={<StatusLegend colors={STATUS_COLORS.dark} totals={totals} />}>
      {total ? (
        <div className="report-canvas">
          <Doughnut data={data} options={{ ...baseOptions(), cutout: '78%' }} aria-label="Share of requests by status" role="img" />
          <div className="report-total"><strong>{total}</strong>{total === 1 ? 'request' : 'requests'}</div>
        </div>
      ) : <p role="status" className="tw:my-auto tw:text-center">No requests in this period.</p>}
    </ChartCard>
  )
}

// A shared scale below each property name leaves the full width for long labels.
export function ListingBarChart({ title, subtitle, rows, valueLabel, max, format = (value) => value.toLocaleString('en-PH') }) {
  const peak = max ?? Math.max(1, ...rows.map((row) => row.value))
  const table = (
    <table className="ui-table ui-table-compact">
      <thead><tr><th scope="col">Property</th><th scope="col">{valueLabel}</th></tr></thead>
      <tbody>
        {rows.map(({ id, label, value }) => (
          <tr key={id}><th scope="row">{label}</th><td>{format(value)}</td></tr>
        ))}
      </tbody>
    </table>
  )
  return (
    <ChartCard title={title} subtitle={subtitle} table={table}>
      <ul className="report-bars">
        {rows.map(({ id, label, value }) => (
          <li key={id}>
            <span>{label}</span>
            <b>{format(value)}</b>
            <div aria-hidden="true"><span style={{ width: (100 * value / peak) + '%' }} /></div>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}
