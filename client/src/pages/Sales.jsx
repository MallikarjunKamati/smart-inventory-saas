import { useState } from 'react'
import { api } from '../services/api'
import { money } from '../utils/constants'
import { Problem, Skeleton, useLoad } from '../components/ui'
import Photo from '../components/Photo'
import ResourcePage from './ResourcePage'
import './sales.css'

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

function SaleDialog({ product, onClose, onDone }) {
  const { data: customers, reload } = useLoad(() => api.list('customers'), 'cust')
  const [qty, setQty] = useState('1'), [custom, setCustom] = useState(null), [customer, setCustomer] = useState(''), [date, setDate] = useState(today())
  const [newName, setNewName] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const n = Number(qty), total = custom ?? (Number.isFinite(n) ? Math.round(product.price * n * 100) / 100 : 0)
  const addCustomer = async () => {
    const name = newName.trim()
    if (!name) return
    const existing = (customers || []).find((c) => c.name.toLowerCase() === name.toLowerCase())
    try { if (!existing) { await api.save('customers', { name }); await reload() } setCustomer(existing ? existing.name : name); setNewName(''); setMsg('') }
    catch (e) { setMsg(e.response?.data?.message || e.message) }
  }
  const submit = async (e) => {
    e.preventDefault()
    if (!Number.isInteger(n) || n < 1) return setMsg('Enter a quantity of 1 or more.')
    if (n > product.stock) return setMsg(`Only ${product.stock} in stock.`)
    setBusy(true); setMsg('')
    try { await api.save('sales', { customer, product: product.name, quantity: n, total: Number(total), date }); onDone(`Sold ${n} × ${product.name} for ${money(total)}.`) }
    catch (err) { setMsg(err.response?.data?.message || err.message); setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-10 grid place-items-center overflow-auto bg-ink/50 p-4" role="dialog" aria-modal="true" aria-label={`Sell ${product.name}`}>
      <form onSubmit={submit} className="card w-full max-w-md space-y-3">
        <div className="flex items-center gap-3"><Photo item={product} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
          <div><h2 className="text-lg font-bold">{product.name}</h2><p>{money(product.price)} each · {product.stock} in stock</p></div></div>
        <label className="block">Quantity<input className="input mt-1" type="number" min="1" max={product.stock} value={qty} onChange={(e) => { setQty(e.target.value); setCustom(null) }} required autoFocus /></label>
        <label className="block">Customer<select className="input mt-1" value={customer} onChange={(e) => setCustomer(e.target.value)}>
          <option value="">Walk-in customer</option>{(customers || []).map((c) => <option key={c.id}>{c.name}</option>)}</select></label>
        <div className="flex gap-2"><input className="input" placeholder="Add a new customer" aria-label="New customer name" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomer() } }} />
          <button type="button" className="btn" onClick={addCustomer}>Add</button></div>
        <label className="block">Total<input className="input mt-1" type="number" min="0" step="0.01" value={total} onChange={(e) => setCustom(e.target.value)} required /></label>
        <label className="block">Date<input className="input mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        {msg && <p role="alert" className="text-orange-500">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving' : 'Confirm sale'}</button>
        <button type="button" className="ml-3 underline" onClick={onClose}>Cancel</button>
      </form>
    </div>)
}

export default function Sales() {
  const { data: products, loading, error, reload } = useLoad(() => api.list('products'), 'sp')
  const [picked, setPicked] = useState(null), [q, setQ] = useState(''), [showCustomers, setShowCustomers] = useState(false), [version, setVersion] = useState(0), [done, setDone] = useState('')
  const groups = Object.entries((products || []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).reduce((a, p) => { (a[p.category || 'Other'] ||= []).push(p); return a }, {})).sort(([x], [y]) => x.localeCompare(y))
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Sales</h1>
        <button className="btn" aria-expanded={showCustomers} onClick={() => setShowCustomers(!showCustomers)}>{showCustomers ? 'Done' : 'Customers'}</button>
      </div>
      {showCustomers && <ResourcePage name="customers" />}
      {done && <p role="status" className="card font-medium">{done}</p>}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Choose a product to sell</h2>
        <input className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}</div>
          : error ? <Problem error={error} retry={reload} />
          : !groups.length ? <p className="card">{q ? 'No products match your search.' : 'Add products first, then you can sell them here.'}</p>
          : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{groups.map(([category, items]) => (
            <div key={category} className="card"><h3 className="mb-3 text-lg font-bold">{category}</h3>
              <div className="grid grid-cols-2 gap-3">{items.map((p) => (
                <button key={p.id} className="tile" disabled={p.stock < 1} onClick={() => { setDone(''); setPicked(p) }} aria-label={`Sell ${p.name}`}>
                  <Photo item={p} className="aspect-square w-full rounded-2xl object-cover" />
                  <span className="mt-1 block truncate">{p.name}</span>
                  <small className={p.stock <= p.reorder ? 'text-orange-500' : 'opacity-70'}>{p.stock < 1 ? 'Out of stock' : `${money(p.price)} · ${p.stock} left`}</small>
                </button>))}</div></div>))}</div>}
      </section>
      <ResourcePage key={version} name="sales" />
      {picked && <SaleDialog product={picked} onClose={() => setPicked(null)} onDone={(m) => { setPicked(null); setDone(m); setVersion((v) => v + 1); reload() }} />}
    </div>)
}
