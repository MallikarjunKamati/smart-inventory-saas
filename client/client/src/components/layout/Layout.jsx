import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { ACCESS, LABELS } from '../../utils/constants'
export default function Layout() {
  const { session, save } = useAuth()
  const [open, setOpen] = useState(false)
  const [welcome, setWelcome] = useState(() => { const w = sessionStorage.getItem('welcome') || ''; sessionStorage.removeItem('welcome'); return w })
  useEffect(() => { if (welcome) { const t = setTimeout(() => setWelcome(''), 5000); return () => clearTimeout(t) } }, [welcome])
  const shop = session.businesses.find((b) => b.id === session.business)
  useEffect(() => {
    if (shop.logo !== undefined) return
    const id = shop.id
    api.getShop().then((s) => {
      const now = JSON.parse(localStorage.getItem('session') || 'null')
      if (now) save({ ...now, businesses: now.businesses.map((b) => (b.id === id ? { ...b, logo: s.logo || '' } : b)) })
    }).catch(() => {})
  }, [shop.id, shop.logo])
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-ink p-4 text-white sticky top-0 z-20 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:self-start md:overflow-y-auto">
        <div className="flex justify-between text-lg font-bold">Smart Inventory
          <button className="text-sm md:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button></div>
        <nav className={`${open ? 'block' : 'hidden'} mt-4 md:block`}>
          {ACCESS[session.user.role].map((p) => <NavLink key={p} to={`/${p}`} onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-md px-3 py-2 capitalize ${isActive ? 'bg-brand' : 'hover:bg-white/10'}`}>{LABELS[p] || p}</NavLink>)}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-3 py-3 md:px-6">
          <div className="mr-auto flex min-w-0 items-center gap-3">
            {shop.logo && <img src={shop.logo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover md:h-12 md:w-12" />}
            <p className="truncate text-xl font-bold md:text-3xl">{shop.name}</p></div>
          <select aria-label="Business" className="input !w-auto" value={session.business} onChange={(e) => save({ ...session, business: e.target.value })}>
            {session.businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <div>{session.user.name} ({session.user.role}) <button className="ml-3 underline" onClick={() => save(null)}>Log out</button></div>
        </header>
        <main className="p-3 md:p-6" key={session.business}>{welcome && <p role="status" className="card mb-4 flex justify-between gap-3 font-medium">{welcome}<button aria-label="Dismiss" onClick={() => setWelcome('')}>✕</button></p>}<Outlet /></main>
      </div>
    </div>)
}
