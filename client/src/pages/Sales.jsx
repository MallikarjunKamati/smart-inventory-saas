import { useState } from 'react'
import { api } from '../services/api'
import { money } from '../utils/constants'
import { Problem, Skeleton, useLoad } from '../components/ui'
import Photo from '../components/Photo'
import ResourcePage from './ResourcePage'
import './sales.css'

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const lineTotal = (l) => Math.round(Number(l.price) * Number(l.quantity) * 100) / 100 || 0
const basketTotal = (basket) => Math.round(basket.reduce((a, l) => a + lineTotal(l), 0) * 100) / 100

function Checkout({ basket, setBasket, onClose, onDone }) {
  const { data: customers, reload } = useLoad(() => api.list('customers'), 'cust')
  const [customer, setCustomer] = useState(''), [date, setDate] = useState(today()), [newName, setNewName] = useState('')
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const change = (id, patch) => setBasket((b) => b.map((l) => (l.product.id === id ? { ...l, ...patch } : l)))
  const remove = (id) => { const rest = basket.filter((l) => l.product.id !== id); setBasket(rest); if (!rest.length) onClose() }
  const addCustomer = async () => {
    const name = newName.trim()
    if (!name) return
    const existing = (customers || []).find((c) => c.name.toLowerCase() === name.toLowerCase())
    try { if (!existing) { await api.save('customers', { name }); await reload() } setCustomer(existing ? existing.name : name); setNewName(''); setMsg('') }
    catch (e) { setMsg(e.response?.data?.message || e.message) }
  }
  const submit = async (e) => {
    e.preventDefault()
    for (const l of basket) {
      const q = Number(l.quantity), p = Number(l.price)
      if (!Number.isInteger(q) || q < 1) return setMsg(`Enter a quantity of 1 or more for ${l.product.name}.`)
      if (q > l.product.stock) return setMsg(`Only ${l.product.stock} of ${l.product.name} in stock.`)
      if (!Number.isFinite(p) || p < 0) return setMsg(`Enter a price for ${l.product.name}.`)
    }
    setBusy(true); setMsg('')
    try {
      await api.save('sales', { customer, date, items: basket.map((l) => ({ product: l.product.id, quantity: Number(l.quantity), price: Number(l.price) })) })
      onDone(`Sale saved: ${basket.length} product${basket.length > 1 ? 's' : ''}, ${money(basketTotal(basket))}.`)
    } catch (err) { setMsg(err.response?.data?.message || err.message); setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-20 grid place-items-center overflow-auto bg-ink/50 p-4" role="dialog" aria-modal="true" aria-label="Review sale">
      <form onSubmit={submit} className="card w-full max-w-lg space-y-3">
        <h2 className="text-xl font-bold">Review sale</h2>
        {basket.map((l) => (
          <div key={l.product.id} className="space-y-2 rounded-2xl border border-slate-500/30 p-3">
            <div className="flex items-center gap-3"><Photo item={l.product} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
              <div className="mr-auto min-w-0"><p className="truncate font-bold">{l.product.name}</p><small className="opacity-70">{l.product.category && `${l.product.category} · `}{l.product.stock} in stock</small></div>
              <button type="button" className="round" aria-label={`Remove ${l.product.name}`} onClick={() => remove(l.product.id)}>✕</button></div>
            <div className="grid grid-cols-3 items-end gap-2">
              <label className="block">Qty<input className="input mt-1" type="number" min="1" max={l.product.stock} value={l.quantity} onChange={(e) => change(l.product.id, { quantity: e.target.value })} required /></label>
              <label className="block">Price each<input className="input mt-1" type="number" min="0" step="0.01" value={l.price} onChange={(e) => change(l.product.id, { price: e.target.value })} required /></label>
              <p className="pb-2 text-right font-bold">{money(lineTotal(l))}</p></div>
          </div>))}
        <p className="flex justify-between text-xl font-bold"><span>Total</span><span>{money(basketTotal(basket))}</span></p>
        <label className="block">Customer<select className="input mt-1" value={customer} onChange={(e) => setCustomer(e.target.value)}>
          <option value="">Walk-in customer</option>{(customers || []).map((c) => <option key={c.id}>{c.name}</option>)}</select></label>
        <div className="flex gap-2"><input className="input" placeholder="Add a new customer" aria-label="New customer name" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomer() } }} />
          <button type="button" className="btn" onClick={addCustomer}>Add</button></div>
        <label className="block">Date<input className="input mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        {msg && <p role="alert" className="text-orange-500">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving' : 'Confirm sale'}</button>
        <button type="button" className="ml-3 underline" onClick={onClose}>Back to products</button>
      </form>
    </div>)
}

export default function Sales() {
  const { data: products, loading, error, reload } = useLoad(() => api.list('products'), 'sp')
  const [basket, setBasket] = useState([]), [checkout, setCheckout] = useState(false), [q, setQ] = useState('')
  const [showCustomers, setShowCustomers] = useState(false), [version, setVersion] = useState(0), [done, setDone] = useState('')
  const add = (p) => { setDone(''); setBasket((b) => b.some((l) => l.product.id === p.id)
    ? b.map((l) => (l.product.id === p.id ? { ...l, quantity: Math.min(Number(l.quantity) + 1, p.stock) } : l))
    : [...b, { product: p, quantity: 1, price: p.price }]) }
  const count = basket.reduce((a, l) => a + (Number(l.quantity) || 0), 0)
  const groups = Object.entries((products || []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).reduce((a, p) => { (a[p.category || 'Other'] ||= []).push(p); return a }, {})).sort(([x], [y]) => x.localeCompare(y))
  return (
    <div className={`space-y-6 ${basket.length ? 'pb-24' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Sales</h1>
        <button className="btn" aria-expanded={showCustomers} onClick={() => setShowCustomers(!showCustomers)}>{showCustomers ? 'Done' : 'Customers'}</button>
      </div>
      {showCustomers && <ResourcePage name="customers" />}
      {done && <p role="status" className="card font-medium">{done}</p>}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Tap products to add them to the sale</h2>
        <input className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}</div>
          : error ? <Problem error={error} retry={reload} />
          : !groups.length ? <p className="card">{q ? 'No products match your search.' : 'Add products first, then you can sell them here.'}</p>
          : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{groups.map(([category, items]) => (
            <div key={category} className="card"><h3 className="mb-3 text-lg font-bold">{category}</h3>
              <div className="grid grid-cols-2 gap-3">{items.map((p) => {
                const inBasket = basket.find((l) => l.product.id === p.id)
                return (
                  <button key={p.id} className="tile" disabled={p.stock < 1} onClick={() => add(p)} aria-label={`Add ${p.name} to the sale`}>
                    {inBasket && <span className="badge">{inBasket.quantity}</span>}
                    <Photo item={p} className="aspect-square w-full rounded-2xl object-cover" />
                    <span className="mt-1 block truncate">{p.name}</span>
                    <small className={p.stock <= p.reorder ? 'text-orange-500' : 'opacity-70'}>{p.stock < 1 ? 'Out of stock' : `${money(p.price)} · ${p.stock} left`}</small>
                  </button>)})}</div></div>))}</div>}
      </section>
      <ResourcePage key={version} name="sales" />
      {basket.length > 0 && !checkout && (
        <div className="card basket-bar" role="region" aria-label="Current sale">
          <p><b>{count} item{count > 1 ? 's' : ''}</b> · {money(basketTotal(basket))}</p>
          <span className="flex items-center gap-3"><button className="underline" onClick={() => setBasket([])}>Clear</button><button className="btn" onClick={() => setCheckout(true)}>Review sale</button></span>
        </div>)}
      {checkout && <Checkout basket={basket} setBasket={setBasket} onClose={() => setCheckout(false)} onDone={(m) => { setCheckout(false); setBasket([]); setDone(m); setVersion((v) => v + 1); reload() }} />}
    </div>)
}
