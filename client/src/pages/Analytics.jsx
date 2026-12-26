import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../services/api'
import { lineItems } from '../utils/sales'
import { money } from '../utils/constants'
import { Problem, Skeleton, useLoad } from '../components/ui'
const COLORS = ['#5b45f5', '#f4bf4f', '#c4bdfb', '#34d399']
const total = (rows, key = 'total') => rows.reduce((a, r) => a + r[key], 0)
const group = (rows, key) => Object.entries(rows.reduce((a, r) => ({ ...a, [r[key]]: (a[r[key]] || 0) + r.total }), {})).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
export default function Analytics() {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.list('sales'), api.list('products')]), 'an')
  const [months, setMonths] = useState(8)
  if (loading) return <div className="grid gap-4 lg:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-80" />)}</div>
  if (error) return <Problem error={error} retry={reload} />
  const [sales, products] = data, now = new Date()
  const series = [...Array(months)].map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const rows = sales.filter((s) => s.date.startsWith(key))
    return { name: d.toLocaleString('en', { month: 'short' }), value: total(rows), units: total(rows, 'quantity') }
  })
  const shown = lineItems(sales).map((s) => ({ ...s, category: s.category || products.find((p) => p.name === s.product)?.category || 'Other' }))
  const cats = group(shown, 'category')
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex items-center justify-between lg:col-span-2"><h1 className="text-2xl font-bold">Analytics</h1>
        <select aria-label="Period" className="input !w-auto" value={months} onChange={(e) => setMonths(+e.target.value)}><option value={8}>Last 8 months</option><option value={12}>Last 12 months</option></select></div>
      <section className="card"><h2 className="text-xl font-bold">Total sales</h2><p className="mb-3 text-3xl font-bold">{money(total(series, 'value'))}</p>
        <ResponsiveContainer height={230}><AreaChart data={series}><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip formatter={money} /><Area type="step" dataKey="value" name="Sales" stroke="#5b45f5" strokeWidth={2} fill="#5b45f5" fillOpacity={0.15} /></AreaChart></ResponsiveContainer></section>
      <section className="card"><h2 className="text-xl font-bold">Units sold</h2><p className="mb-3 text-3xl font-bold">{total(series, 'units')}</p>
        <ResponsiveContainer height={230}><BarChart data={series}><XAxis dataKey="name" axisLine={false} tickLine={false} /><Tooltip cursor={false} /><Bar dataKey="units" name="Units" fill="#5b45f5" radius={8} background={{ fill: '#5b45f522', radius: 8 }} /></BarChart></ResponsiveContainer></section>
      <section className="card"><h2 className="text-xl font-bold">All-time sales by category</h2>
        <ResponsiveContainer height={200}><PieChart><Pie data={cats} dataKey="value" startAngle={180} endAngle={0} cy="90%" innerRadius={90} outerRadius={150} paddingAngle={2} cornerRadius={6} stroke="none">{cats.map((c, i) => <Cell key={c.name} fill={COLORS[i % 4]} />)}</Pie><Tooltip formatter={money} /></PieChart></ResponsiveContainer>
        <p className="mt-2 flex flex-wrap justify-center gap-4">{cats.map((c, i) => <span key={c.name}><span style={{ color: COLORS[i % 4] }}>■ </span>{c.name}</span>)}</p></section>
      <section className="card"><h2 className="mb-2 text-xl font-bold">Top products</h2>
        {group(lineItems(sales), 'product').slice(0, 4).map((p, i) => <div key={p.name} className="flex items-center gap-3 py-2"><span className="grid h-11 w-11 place-items-center rounded-full font-bold text-black" style={{ background: COLORS[(i % 3) + 1] }}>{p.name[0]}</span><span className="mr-auto">{p.name}</span><b>{money(p.value)}</b></div>)}</section>
    </div>)
}
