import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ACCESS } from '../../utils/constants'
export default function Layout() {
  const { session, save } = useAuth()
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-ink p-4 text-white md:w-56">
        <div className="flex justify-between text-lg font-bold">Smart Inventory
          <button className="text-sm md:hidden" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button></div>
        <nav className={`${open ? 'block' : 'hidden'} mt-4 md:block`}>
          {ACCESS[session.user.role].map((p) => <NavLink key={p} to={`/${p}`} onClick={() => setOpen(false)} className={({ isActive }) => `block rounded-md px-3 py-2 capitalize ${isActive ? 'bg-brand' : 'hover:bg-white/10'}`}>{p}</NavLink>)}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-6 py-3">
          <select aria-label="Business" className="input !w-auto" value={session.business} onChange={(e) => save({ ...session, business: e.target.value })}>
            {session.businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <div>{session.user.name} ({session.user.role}) <button className="ml-3 underline" onClick={() => save(null)}>Log out</button></div>
        </header>
        <main className="p-6" key={session.business}><Outlet /></main>
      </div>
    </div>)
}
