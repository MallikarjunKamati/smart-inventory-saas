import { useEffect, useState } from 'react'
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') !== 'light')
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light') }, [dark])
  return <button role="switch" aria-checked={dark} aria-label="Dark theme" onClick={() => setDark(!dark)} className="theme">
    <span className={dark ? '' : 'on'}>☀️</span><span className={dark ? 'on' : ''}>🌙</span></button>
}
