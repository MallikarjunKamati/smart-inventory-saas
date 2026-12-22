import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { Problem, Skeleton, useLoad } from '../components/ui'

// Shrinks the chosen picture so it stays small enough to store
async function shrink(file, max, type) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) })
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL(type, 0.8)
}
export default function Settings() {
  const { session, save } = useAuth()
  const { data, loading, error, reload } = useLoad(api.getShop, 's')
  const [shop, setShop] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const current = session.businesses.find((b) => b.id === session.business)
  useEffect(() => { if (data) setShop({ name: current.name, phone: '', email: '', address: '', gstin: '', logo: '', image: '', ...data }) }, [data])
  if (error) return <Problem error={error} retry={reload} />
  if (loading || !shop) return <div className="mx-auto max-w-2xl space-y-3"><Skeleton className="h-10" /><Skeleton className="h-96" /></div>
  const set = (k, v) => { setShop((s) => ({ ...s, [k]: v })); setMsg('') }
  const pick = async (k, file) => {
    if (!file) return
    try { set(k, await shrink(file, k === 'logo' ? 300 : 900, k === 'logo' ? 'image/png' : 'image/jpeg')) } catch { setMsg('That file could not be read. Try a JPG or PNG.') }
  }
  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await api.saveShop(shop)
      save({ ...session, businesses: session.businesses.map((b) => b.id === session.business ? { ...b, name: shop.name, logo: shop.logo } : b) })
      setMsg('Shop details saved.')
    } catch (err) { setMsg(err.response?.data?.message || 'Could not save. The pictures may be too large.') }
    setBusy(false)
  }
  const field = (k, label, props) => <label className="block">{label}<input className="input mt-1" value={shop[k]} onChange={(e) => set(k, e.target.value)} {...props} /></label>
  const picture = (k, label) => <div className="space-y-2"><p>{label}</p>
    {shop[k] && <img src={shop[k]} alt={label} className={k === 'logo' ? 'h-24 w-24 rounded-full object-cover' : 'max-h-40 max-w-full rounded-xl object-contain'} />}
    <input type="file" className="block w-full" accept="image/png,image/jpeg,image/webp" aria-label={label} onChange={(e) => pick(k, e.target.files[0])} />
    {shop[k] && <button type="button" className="underline" onClick={() => set(k, '')}>Remove</button>}</div>
  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Shop settings</h1>
      <section className="card space-y-3">
        {field('name', 'Shop name', { required: true })}
        {field('phone', 'Contact number', { type: 'tel' })}
        {field('email', 'Email', { type: 'email' })}
        <label className="block">Address<textarea className="input mt-1 !rounded-xl" rows="3" value={shop.address} onChange={(e) => set('address', e.target.value)} /></label>
        {field('gstin', 'GSTIN (optional)')}
      </section>
      <section className="card grid gap-4 sm:grid-cols-2">{picture('logo', 'Shop logo')}{picture('image', 'Shop photo')}</section>
      <button className="btn w-full sm:w-auto" disabled={busy}>{busy ? 'Saving' : 'Save changes'}</button>
      {msg && <p role="status">{msg}</p>}
    </form>)
}
