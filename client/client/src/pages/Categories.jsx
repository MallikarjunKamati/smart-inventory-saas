import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { money, RESOURCES } from '../utils/constants'
import { Problem, Skeleton, useLoad } from '../components/ui'
import ResourcePage, { Editor } from './ResourcePage'

// Openverse search limited to CC0 and public domain images; results are cached in the browser
function Photo({ item }) {
  const key = `photo:${item.name}`
  const [src, setSrc] = useState(() => localStorage.getItem(key))
  const shown = item.image || src
  useEffect(() => {
    if (item.image || src !== null) return
    const q = encodeURIComponent(item.query || item.name)
    fetch(`https://api.openverse.org/v1/images/?q=${q}&license=cc0,pdm&page_size=1`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { const url = d.results[0]?.thumbnail || ''; if (url) localStorage.setItem(key, url); setSrc(url) })
      .catch(() => setSrc(''))
  }, [item.image])
  const box = 'h-24 w-24 shrink-0 rounded-xl'
  if (shown === null) return <Skeleton className={box} />
  if (!shown) return <div className={`${box} grid place-items-center bg-zinc-800 text-3xl`} aria-hidden="true">{item.name[0]}</div>
  return <img className={`${box} object-cover`} src={shown} alt={item.name} loading="lazy" onError={() => { localStorage.removeItem(key); setSrc('') }} />
}
function Price({ item, onDone }) {
  const [editing, setEditing] = useState(false), [v, setV] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const done = () => { setEditing(false); setMsg('') }
  const submit = async (e) => {
    e.preventDefault()
    const price = Number(v)
    if (v === '' || !Number.isFinite(price) || price < 0) return setMsg('Enter a price of 0 or more.')
    setBusy(true)
    try { await api.save('products', { ...item, price }); await onDone(); done() } catch (err) { setMsg(err.response?.data?.message || err.message) }
    setBusy(false)
  }
  if (!editing) return <span className="flex items-center gap-2"><b className="rounded-full bg-white px-4 py-1.5 font-medium text-black">{money(item.price)}</b>
    <button className="round text-lg" aria-label={`Edit price of ${item.name}`} onClick={() => { setV(String(item.price)); setEditing(true) }}>✎</button></span>
  return <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
    <input className="input !w-28" type="number" min="0" step="0.01" aria-label={`New price for ${item.name}`} value={v} onChange={(e) => setV(e.target.value)} autoFocus />
    <button className="round" disabled={busy} aria-label="Save price">✓</button>
    <button type="button" className="round" aria-label="Cancel" onClick={done}>✕</button>
    {msg && <span role="alert" className="w-full text-orange-500">{msg}</span>}</form>
}
export default function Categories() {
  const { data, loading, error, reload } = useLoad(() => Promise.all([api.list('categories'), api.list('products')]), 'c')
  const [cat, setCat] = useState('All'), [q, setQ] = useState(''), [manage, setManage] = useState(false), [adding, setAdding] = useState(false)
  if (loading) return <div className="mx-auto max-w-3xl space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
  if (error) return <Problem error={error} retry={reload} />
  const [cats, products] = data
  const items = products.filter((p) => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()))
  const remove = (p) => window.confirm(`Delete ${p.name}?`) && api.remove('products', p.id).then(reload).catch((e) => window.alert(e.response?.data?.message || e.message))
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Categories</h1>
        <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => setAdding(true)}>Add product</button>
        <button className="btn" aria-expanded={manage} onClick={() => { if (manage) reload(); setManage(!manage) }}>{manage ? 'Done' : 'Manage categories'}</button></div>
      </div>
      {adding && <Editor fields={RESOURCES.products.fields} row={{ category: cat === 'All' ? '' : cat }} onClose={() => setAdding(false)} onSave={async (row) => { if (products.some((x) => x.id !== row.id && x.name.trim().toLowerCase() === row.name.trim().toLowerCase())) throw new Error('That name already exists.'); await api.save('products', row); setAdding(false); reload() }} />}
      {manage && <ResourcePage name="categories" />}
      <input className="input" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex gap-2 overflow-x-auto">{['All', ...cats.map((c) => c.name)].map((c) => <button key={c} aria-pressed={c === cat} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full px-4 py-1.5 ${c === cat ? 'bg-white text-black' : 'bg-zinc-900'}`}>{c}</button>)}</div>
      {items.map((p) => <article key={p.id} className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-black p-3">
        <Photo item={p} />
        <div className="min-w-0 flex-1"><h2 className="font-bold">{p.name}</h2><p className="text-zinc-400">{p.category}</p>
          <p className={p.stock <= p.reorder ? 'text-orange-400' : 'text-zinc-400'}>{p.stock} in stock{p.stock <= p.reorder && ' (low)'}</p></div>
        <span className="flex flex-wrap items-center gap-2"><Price item={p} onDone={reload} /><button className="round" aria-label={`Delete ${p.name}`} onClick={() => remove(p)}>🗑</button></span>
      </article>)}
      {!items.length && <p className="card">No items found.</p>}
    </div>)
}
