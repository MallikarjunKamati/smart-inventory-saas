import { useState } from 'react'
import ResourcePage from './ResourcePage'
const TABS = [['sales', 'Sales'], ['customers', 'Customers']]
export default function SalesCustomers() {
  const [tab, setTab] = useState('sales')
  return (
    <div className="space-y-4">
      <div className="pills w-fit" role="group" aria-label="Sales and customers">
        {TABS.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <ResourcePage key={tab} name={tab} />
    </div>)
}
