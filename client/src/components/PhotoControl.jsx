import { useRef, useState } from 'react'
import { api } from '../services/api'
import { shrink } from '../utils/image'
// Add, change or remove a product's photo without opening the edit form
export default function PhotoControl({ item, onDone }) {
  const input = useRef(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const save = async (image) => {
    setBusy(true); setMsg('')
    try { await api.save('products', { ...item, image }); await onDone() } catch (e) { setMsg(e.response?.data?.message || e.message) }
    setBusy(false)
  }
  const pick = async (file) => {
    if (!file) return
    try { await save(await shrink(file, 320, 'image/jpeg')) } catch { setMsg('That file could not be read. Try a JPG or PNG.') }
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { pick(e.target.files[0]); e.target.value = '' }} />
      <button type="button" disabled={busy} className="underline" onClick={() => input.current.click()}>{busy ? 'Saving' : item.image ? 'Change photo' : 'Add photo'}</button>
      {item.image && !busy && <button type="button" className="underline" onClick={() => window.confirm(`Remove the photo of ${item.name}?`) && save('')}>Remove photo</button>}
      {msg && <span role="alert" className="text-orange-500">{msg}</span>}
    </span>)
}
