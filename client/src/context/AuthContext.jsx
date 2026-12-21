import { createContext, useContext, useState } from 'react'
const Ctx = createContext()
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
  const [session, set] = useState(() => JSON.parse(localStorage.getItem('session') || 'null'))
  const save = (s) => { s ? localStorage.setItem('session', JSON.stringify(s)) : localStorage.removeItem('session'); set(s) }
  return <Ctx.Provider value={{ session, save }}>{children}</Ctx.Provider>
}
