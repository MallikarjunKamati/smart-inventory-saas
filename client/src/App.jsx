import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { ACCESS, RESOURCES } from './utils/constants'
import Layout from './components/layout/Layout'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import ResourcePage from './pages/ResourcePage'
function Protected() {
  const { session } = useAuth(), page = useLocation().pathname.split('/')[1]
  if (!session) return <Navigate to="/login" replace />
  if (page && !ACCESS[session.user.role].includes(page)) return <Navigate to="/dashboard" replace />
  return <Layout />
}
export default function App() {
  return (
    <Routes>
      {['login', 'register', 'forgot-password'].map((m) => <Route key={m} path={m} element={<Auth mode={m} />} />)}
      <Route element={<Protected />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="analytics" element={<Dashboard analytics />} />
        {Object.keys(RESOURCES).map((n) => <Route key={n} path={n} element={<ResourcePage key={n} name={n} />} />)}
        <Route path="settings" element={<div className="card">Business settings will go here.</div>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>)
}
