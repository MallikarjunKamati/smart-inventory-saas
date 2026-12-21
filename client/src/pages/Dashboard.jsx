import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../services/api'
import { money } from '../utils/constants'
import { Problem, Skeleton, useLoad } from '../components/ui'
const Chart = ({ title, data }) => <section className="card"><h2 className="mb-3 font-bold">{title}</h2>
  <ResponsiveContainer height={240}><BarChart data={data}><XAxis dataKey="name" /><YAxis /><Tooltip formatter={money} /><Bar dataKey="value" name="Sales" fill="#0F766E" /></BarChart></ResponsiveContainer></section>
const group = (rows, key) => Object.entries(rows.reduce((a, r) => ({ ...a, [r[key]]: (a[r[key]] || 0) + r.total }), {})).map(([name, value]) => ({ name, value }))
export default function Dashboard({ analytics }) {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.list('sales'), api.list('products')]), analytics ? 'a' : 'd')
  if (loading) return <div className="grid gap-4 sm:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}<Skeleton className="h-72 sm:col-span-3" /></div>
  if (error) return <Problem error={error} retry={reload} />
  const [sales, products] = data
  const low = products.filter((p) => p.stock <= p.reorder)
  const byDate = group(sales, 'date').sort((a, b) => a.name.localeCompare(b.name))
  if (analytics) return <div className="space-y-4"><h1 className="text-2xl font-bold">Analytics</h1><Chart title="Sales by product" data={group(sales, 'product')} /><Chart title="Sales by customer" data={group(sales, 'customer')} /></div>
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Total sales', money(sales.reduce((a, s) => a + s.total, 0))], ['Products', products.length], ['Low on stock', low.length]].map(([l, v]) => <div key={l} className="card"><p>{l}</p><p className="text-3xl font-bold">{v}</p></div>)}
      </div>
      {low.length > 0 && <section className="card border-l-4 !border-l-low"><h2 className="font-bold text-low">Reorder soon</h2>{low.map((p) => <p key={p.id}>{p.name}: {p.stock} left (reorder at {p.reorder})</p>)}</section>}
      <Chart title="Sales by day" data={byDate} />
    </div>)
}
