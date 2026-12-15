import OverviewFilters from '../dashboard/OverviewFilters'
import { Download } from 'lucide-react'
import { STATUS_ORDER } from './analytics'

export function PeriodPicker({ range, onChange }) {
  return (
    <OverviewFilters label="Chart period" value={range}>
      {['12M', '6M', '30D'].map((item) => (
        <button type="button" key={item} aria-pressed={item === range} onClick={() => onChange(item)}>{item}</button>
      ))}
    </OverviewFilters>
  )
}

// Export generated calendar keys and numbers only, from exactly the series on screen.
export function RequestExport({ series, byStatus = false }) {
  const columns = byStatus ? STATUS_ORDER : []
  const csv = [
    ['Period', 'Requests', ...columns],
    ...series.map(({ key, count, statuses }) => [key, count, ...columns.map((status) => statuses[status])]),
  ].map((row) => row.join(',')).join('\r\n')
  return (
    <a href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}
      download={`requests-${series[0].key}-to-${series.at(-1).key}.csv`}>
      <Download size={15} aria-hidden="true" /> Export CSV
    </a>
  )
}
