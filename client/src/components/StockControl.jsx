import { useState } from 'react'
import { api } from '../services/api'
export default function StockControl({ item, onDone }) {
  const [qty, setQty] = useState('1'), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const change = async (sign) => {
    const n = Number(qty), stock = item.stock + sign * n
    if (!Number.isInteger(n) || n < 1) return setMsg('Enter a whole number, 1 or more.')
    if (stock < 0) return setMsg(`Only ${item.stock} in stock.`)
    setBusy(true); setMsg('')
    try { await api.save('products', { ...item, stock }); await onDone() } catch (e) { setMsg(e.response?.data?.message || e.message) }
    setBusy(false)
  }
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 no-underline">
      <button className="round" disabled={busy} aria-label={`Remove stock from ${item.name}`} onClick={() => change(-1)}>−</button>
      <input className="input !w-20 text-center" type="number" min="1" aria-label={`Quantity for ${item.name}`} value={qty} onChange={(e) => setQty(e.target.value)} />
      <button className="round" disabled={busy} aria-label={`Add stock to ${item.name}`} onClick={() => change(1)}>+</button>
      {busy && <span>Saving</span>}{msg && <span role="alert" className="text-orange-500">{msg}</span>}
    </div>)
}

export function ReorderEditor({ item, onDone }) {
  const [editing, setEditing] = useState(false), [v, setV] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const close = () => { setEditing(false); setMsg('') }
  const submit = async (e) => {
    e.preventDefault()
    const reorder = Number(v)
    if (v === '' || !Number.isInteger(reorder) || reorder < 0) return setMsg('Enter a whole number, 0 or more.')
    setBusy(true)
    try { await api.save('products', { ...item, reorder }); await onDone(); close() } catch (err) { setMsg(err.response?.data?.message || err.message) }
    setBusy(false)
  }
  if (!editing) return <button className="underline" onClick={() => { setV(String(item.reorder)); setEditing(true) }}>Customise</button>
  return <form onSubmit={submit} className="flex flex-wrap items-center justify-end gap-2 no-underline">
    <label className="flex items-center gap-2">Reorder at<input className="input !w-20 text-center" type="number" min="0" value={v} onChange={(e) => setV(e.target.value)} autoFocus /></label>
    <button className="round" disabled={busy} aria-label="Save reorder level">✓</button>
    <button type="button" className="round" aria-label="Cancel" onClick={close}>✕</button>
    {msg && <span role="alert" className="w-full text-orange-500">{msg}</span>}</form>
}
