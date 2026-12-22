import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, LIVE } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Crates from '../components/layout/Crates'
const TITLES = { login: 'Log in', register: 'Create account', 'forgot-password': 'Reset password' }
export default function Auth({ mode }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const { save } = useAuth(), go = useNavigate()
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('')
    try {
      const res = await api.auth(mode, Object.fromEntries(new FormData(e.target)))
      if (mode === 'forgot-password') setMsg(LIVE ? 'Check your email for a reset link.' : 'Demo mode: no email is sent.')
      else { save({ ...res, business: res.businesses[0].id }); go('/dashboard') }
    } catch (err) { setMsg(err.response?.data?.message || err.message) }
    setBusy(false)
  }
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden place-content-center bg-ink text-center text-white md:grid"><Crates /><p className="text-xl font-bold">Your stock, sales and invoices in one place</p></div>
      <div className="grid place-items-center p-4">
      <form key={mode} onSubmit={submit} className="card w-full max-w-sm space-y-3">
        <h1 className="text-2xl font-bold">{TITLES[mode]}</h1>
        {mode === 'register' && <><input className="input" name="name" placeholder="Your name" required /><input className="input" name="businessName" placeholder="Business name" required /></>}
        <input className="input" name="email" type="email" placeholder="Email" required />
        {mode !== 'forgot-password' && <input className="input" name="password" type="password" placeholder="Password" minLength={6} required />}
        <button className="btn w-full" disabled={busy}>{busy ? 'Please wait' : TITLES[mode]}</button>
        {msg && <p role="status">{msg}</p>}
        <p className="flex justify-between text-sm underline">
          <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Create account' : 'Back to log in'}</Link>
          {mode === 'login' && <Link to="/forgot-password">Forgot password?</Link>}</p>
      </form>
      </div>
    </div>)
}
