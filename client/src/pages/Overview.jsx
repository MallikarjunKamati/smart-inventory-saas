import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { api } from '../services/api'
import { lineItems } from '../utils/sales'
import { money } from '../utils/constants'
import { Problem, Skeleton, useLoad } from '../components/ui'
import './overview.css'
const COLORS = ['#fb8c3c', '#6fce8b', '#e8c64a', '#7aa7f5', '#b79cf5']
const pad = (n) => String(n).padStart(2, '0')
const sum = (rows) => rows.reduce((a, r) => a + r.total, 0)
export default function Overview() {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.list('sales'), api.list('products')]), 'o')
  const now = new Date()
  const [period, setPeriod] = useState('Monthly')
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [day, setDay] = useState(null)
  if (loading) return <div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-96 lg:col-span-2" /><Skeleton className="h-96" />{[1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>
  if (error) return <Problem error={error} retry={reload} />
  const [sales, products] = data
  const bars = [...Array(period === 'Monthly' ? 12 : 7)].map((_, i, all) => {
    const back = all.length - 1 - i
    const d = period === 'Monthly' ? new Date(now.getFullYear(), now.getMonth() - back, 1) : new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}` + (period === 'Monthly' ? '' : `-${pad(d.getDate())}`)
    return { key, label: d.toLocaleString('en', period === 'Monthly' ? { month: 'short' } : { weekday: 'short' }), value: sum(sales.filter((s) => s.date.startsWith(key))) }
  })
  const max = Math.max(...bars.map((b) => b.value), 1)
  const prefix = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`
  const blanks = (month.getDay() + 6) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const picked = sales.filter((s) => s.date.startsWith(day || prefix))
  const move = (n) => { setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1)); setDay(null) }
  const cats = Object.entries(lineItems(sales).reduce((a, s) => { const c = s.category || products.find((p) => p.name === s.product)?.category || 'Other'; a[c] = (a[c] || 0) + s.total; return a }, {})).map(([name, value]) => ({ name, value }))
  const low = products.filter((p) => p.stock <= p.reorder)
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <h1 className="text-3xl lg:col-span-3">Overview</h1>
      <section className="card lg:col-span-2">
        <div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl">Revenue</h2>
          <div className="pills">{['Weekly', 'Monthly'].map((p) => <button key={p} aria-pressed={p === period} onClick={() => setPeriod(p)}>{p}</button>)}</div></div>
        <p className="mt-3 text-4xl">{money(bars.reduce((a, b) => a + b.value, 0))}</p>
        <p className="mb-3 text-slate-400">{period === 'Monthly' ? 'Last 12 months' : 'Last 7 days'}</p>
        <div className="bars">{bars.map((b) => <div key={b.key} title={`${b.label}: ${money(b.value)}`}>
          <div className="track"><div className={b.value === max ? 'fill best' : 'fill'} style={{ height: `${Math.max((b.value / max) * 100, 4)}%` }} /></div><small>{b.label}</small></div>)}</div>
      </section>
      <section className="card">
        <div className="flex items-center justify-between"><button className="round" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
          <h2>{month.toLocaleString('en', { month: 'long', year: 'numeric' })}</h2><button className="round" aria-label="Next month" onClick={() => move(1)}>›</button></div>
        <div className="cal">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
          {[...Array(blanks)].map((_, i) => <i key={i} />)}
          {[...Array(days)].map((_, i) => { const iso = `${prefix}-${pad(i + 1)}`; return <button key={iso} aria-pressed={day === iso} className={sales.some((s) => s.date === iso) ? 'has' : ''} onClick={() => setDay(day === iso ? null : iso)}>{i + 1}</button> })}</div>
        <p className="mt-3 text-slate-400">{day ? 'Sales that day' : 'Sales this month'}</p><p className="text-3xl">{money(sum(picked))}</p>
      </section>
      <section className="card"><h2 className="text-xl">Stock summary</h2>
        <p className="my-3 text-slate-400">{low.length ? `${low.length} product(s) need reordering.` : 'All products are well stocked.'}</p>
        {low.slice(0, 4).map((p) => <p key={p.id} className="flex justify-between py-1">{p.name}<span className="text-orange-400">{p.stock} left</span></p>)}
        <Link className="mt-3 inline-block underline" to="/stock">View stock</Link></section>
      <section className="card"><h2 className="text-xl">Sales by category</h2>
        <ResponsiveContainer height={200}><PieChart><Pie data={cats} dataKey="value" innerRadius={62} outerRadius={88} paddingAngle={4} cornerRadius={6} stroke="none">{cats.map((c, i) => <Cell key={c.name} fill={COLORS[i % 5]} />)}</Pie><Tooltip formatter={money} /></PieChart></ResponsiveContainer>
        {cats.map((c, i) => <p key={c.name} className="flex justify-between"><span><span style={{ color: COLORS[i % 5] }}>● </span>{c.name}</span>{money(c.value)}</p>)}</section>
      <section className="card"><div className="flex justify-between"><h2 className="text-xl">Recent invoices</h2><Link className="round" aria-label="New sale" to="/sales">+</Link></div>
        {[...sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map((s) => <div key={s.id} className="flex justify-between border-b border-white/10 py-3"><span>{s.customer}<small className="block text-slate-400">{s.date}</small></span>{money(s.total)}</div>)}
        <Link className="mt-3 inline-block underline" to="/invoices">View all invoices</Link></section>
    </div>)
}
