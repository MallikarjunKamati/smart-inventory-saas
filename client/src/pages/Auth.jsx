import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, LIVE } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Crates from '../components/layout/Crates'
import './auth.css'
const TITLES = { login: ['Welcome!', 'Log in'], register: ['Get started', 'Create account'], 'forgot-password': ['Reset password', 'Send link'] }
export default function Auth({ mode }) {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [show, setShow] = useState(false)
  const { save } = useAuth(), go = useNavigate()
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('')
    try {
      const body = Object.fromEntries(new FormData(e.target)), res = await api.auth(mode, body)
      if (mode === 'forgot-password') setMsg(LIVE ? 'Check your email for a reset link.' : 'Demo mode: no email is sent.')
      else {
        const seen = `seen:${String(body.email).toLowerCase()}`
        if (mode === 'login' && localStorage.getItem(seen)) sessionStorage.setItem('welcome', `Welcome back, ${res.user.name}!`)
        localStorage.setItem(seen, '1')
        save({ ...res, business: res.businesses[0].id }); go('/dashboard')
      }
    } catch (err) { setMsg(err.response?.data?.message || err.message) }
    setBusy(false)
  }
  const [title, action] = TITLES[mode]
  return (
    <div className="auth">
      <div className="panel">
        <p className="brand">Smart<span>Inventory</span></p>
        <form key={mode} onSubmit={submit}>
          {mode !== 'forgot-password' && <div className="tabs"><Link to="/login" className={mode === 'login' ? 'on' : ''}>Login</Link><Link to="/register" className={mode === 'register' ? 'on' : ''}>Create new account</Link></div>}
          <h1>{title}</h1>
          {mode === 'register' && <><label>Your name<input name="name" required /></label><label>Business name<input name="businessName" required /></label></>}
          <label>Email<input name="email" type="email" required /></label>
          {mode !== 'forgot-password' && <label>Password
            <span className="pw"><input name="password" type={show ? 'text' : 'password'} minLength={6} required />
              <button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></span></label>}
          {mode === 'login' && <Link to="/forgot-password">Forgot password?</Link>}
          <button className="go" disabled={busy}>{busy ? 'Please wait' : action}</button>
          {msg && <p role="status">{msg}</p>}
          {mode !== 'forgot-password' && <><p className="or">or</p>
            {['Google', 'Facebook'].map((n) => <button key={n} type="button" className="social" onClick={() => LIVE ? window.location.assign(`${import.meta.env.VITE_API_URL}/auth/${n.toLowerCase()}`) : setMsg(`${n} sign-in needs to be set up on your backend first.`)}><b>{n === 'Google' ? 'G' : 'f'}</b> Sign in with {n}</button>)}</>}
          <p>{mode === 'login' ? <>Don’t have an account? <Link to="/register">Sign up</Link></> : <Link to="/login">Back to log in</Link>}</p>
        </form>
      </div>
      <div className="show">
        <h2>Every crate counted.<span>Every sale tracked.</span></h2>
        <div className="stage"><div className="ring back" /><Crates /><div className="pedestal" /><div className="ring front" /></div>
      </div>
    </div>)
}
