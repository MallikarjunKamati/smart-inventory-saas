import { useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import PhotoControl from '../components/PhotoControl'
import StockControl, { ReorderEditor } from '../components/StockControl'
import { shrink } from '../utils/image'
import { printInvoice } from '../utils/printInvoice'
import { money, RESOURCES } from '../utils/constants'
import { Problem, TableSkeleton, useLoad } from '../components/ui'
export function Editor({ fields, row, onClose, onSave }) {
  const [options, setOptions] = useState({}), [pics, setPics] = useState(() => Object.fromEntries(fields.filter((f) => f.type === 'image').map((f) => [f.key, row[f.key] || '']))), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  useLoad(async () => { for (const f of fields) if (typeof f.from === 'string') { const l = await api.list(f.from); setOptions((o) => ({ ...o, [f.key]: l.map((x) => (f.from === 'products' ? { value: x.id, label: x.category ? `${x.name} (${x.category})` : x.name } : { value: x.name, label: x.name })) })) } }, 'opts')
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    const values = Object.fromEntries(new FormData(e.target))
    fields.forEach((f) => { if (['number', 'money'].includes(f.type)) values[f.key] = Number(values[f.key]) })
    fields.forEach((f) => { if (f.type === 'image') values[f.key] = pics[f.key] })
    try { await onSave({ ...row, ...values }) } catch (err) { setMsg(err.response?.data?.message || err.message); setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-10 grid place-items-center overflow-auto bg-ink/50 p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="card w-full max-w-md space-y-3">
        {fields.map((f) => f.type === 'image' ? <div key={f.key} className="space-y-2"><p>{f.label}</p>
          {pics[f.key] && <img src={pics[f.key]} alt="" className="h-24 w-24 rounded-xl object-cover" />}
          <input type="file" className="block w-full" accept="image/png,image/jpeg,image/webp" aria-label={f.label} onChange={async (e) => { const file = e.target.files[0]; if (file) try { const url = await shrink(file, 320, 'image/jpeg'); setPics((p) => ({ ...p, [f.key]: url })) } catch { setMsg('That file could not be read. Try a JPG or PNG.') } }} />
          {pics[f.key] && <button type="button" className="underline" onClick={() => setPics((p) => ({ ...p, [f.key]: '' }))}>Remove photo</button>}</div>
          : <label key={f.key} className="block">{f.label}
          {f.type === 'select'
            ? <select key={(options[f.key] || []).length} name={f.key} className="input" defaultValue={row[f.key] || ''} required><option value="">Choose one</option>{(Array.isArray(f.from) ? f.from : options[f.key] || []).map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
            : <input name={f.key} className="input" type={f.type === 'money' ? 'number' : f.type} min={f.key === 'quantity' ? 1 : 0} step={f.type === 'money' ? '0.01' : undefined} defaultValue={row[f.key]} required={!['phone', 'email'].includes(f.key)} autoFocus={f === fields[0]} />}
        </label>)}
        {msg && <p role="alert" className="text-red-700">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving' : 'Save'}</button>
        <button type="button" className="ml-3 underline" onClick={onClose}>Cancel</button>
      </form>
    </div>)
}
const UNIQUE = ['products', 'categories', 'customers', 'suppliers']
export default function ResourcePage({ name }) {
  const { title, fields, source = name, readOnly, appendOnly } = RESOURCES[name]
  const { session } = useAuth()
  const { data, loading, error, reload } = useLoad(() => api.list(source), name)
  const [q, setQ] = useState(''), [editing, setEditing] = useState(null)
  const rows = (data || []).filter((r) => fields.some((f) => f.type !== 'image' && String(r[f.key]).toLowerCase().includes(q.toLowerCase())))
  const canEdit = !readOnly && !appendOnly, canDelete = canEdit && session.user.role !== 'Employee'
  const remove = (r) => window.confirm(`Delete ${r.name}?`) && api.remove(source, r.id).then(reload).catch((e) => window.alert(e.response?.data?.message || e.message))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">{title}</h1>
        <input className="input !w-56" placeholder={`Search ${title.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} />
        {!readOnly && <button className="btn" onClick={() => setEditing({})}>Add new</button>}
      </div>
      {loading ? <TableSkeleton /> : error ? <Problem error={error} retry={reload} /> : !rows.length ? <div className="card">{q ? 'No matches. Try another search.' : 'Nothing here yet.'}</div> :
        <div className="card overflow-x-auto"><table className="w-full whitespace-nowrap text-left">
          <thead><tr className="border-b">{fields.map((f) => <th key={f.key} className="p-2">{f.label}</th>)}<th /></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-b last:border-0">
            {fields.map((f) => <td key={f.key} data-label={f.label} className={`p-2 ${f.key === 'stock' && r.stock <= r.reorder ? 'font-bold text-low' : ''}`}>{f.type === 'money' ? money(r[f.key]) : f.type === 'image' ? (r[f.key] ? <img src={r[f.key]} alt="" className="h-10 w-10 rounded-lg object-cover" /> : '—') : r[f.key]}{f.key === 'stock' && r.stock <= r.reorder && ' (low)'}</td>)}
            <td className="space-x-3 p-2 text-right underline">
              {canEdit && <button onClick={() => setEditing(r)}>Edit</button>}
              {canDelete && <button onClick={() => remove(r)}>Delete</button>}
              {name === 'products' && <PhotoControl item={r} onDone={reload} />}
              {name === 'stock' && <div className="flex flex-wrap items-center justify-end gap-3"><StockControl item={r} onDone={reload} /><ReorderEditor item={r} onDone={reload} /></div>}
              {name === 'invoices' && <button onClick={() => printInvoice(r, session.businesses.find((b) => b.id === session.business).name)}>Print or save PDF</button>}</td></tr>)}</tbody>
        </table></div>}
      {editing && <Editor fields={fields} row={editing} onClose={() => setEditing(null)} onSave={async (row) => { if (UNIQUE.includes(name) && (data || []).some((r) => r.id !== row.id && r.name.trim().toLowerCase() === row.name.trim().toLowerCase() && (name !== 'products' || (r.category || '') === (row.category || '')))) throw new Error(name === 'products' ? 'That product already exists in this category.' : 'That name already exists.'); await api.save(source, row); setEditing(null); reload() }} />}
    </div>)
}
