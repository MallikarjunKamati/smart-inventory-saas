import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { ACCESS, RESOURCES } from './utils/constants'
import Layout from './components/layout/Layout'
import Categories from './pages/Categories'
import Analytics from './pages/Analytics'
import ThemeToggle from './components/layout/ThemeToggle'
import Settings from './pages/Settings'
import SalesCustomers from './pages/SalesCustomers'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Overview from './pages/Overview'
import ResourcePage from './pages/ResourcePage'
function Protected() {
  const { session } = useAuth(), page = useLocation().pathname.split('/')[1]
  if (!session) return <Navigate to="/login" replace />
  if (page && !ACCESS[session.user.role].includes(page)) return <Navigate to="/dashboard" replace />
  return <Layout />
}
export default function App() {
  return (
    <>
    <ThemeToggle />
    <Routes>
      {['login', 'register', 'forgot-password'].map((m) => <Route key={m} path={m} element={<Auth mode={m} />} />)}
      <Route element={<Protected />}>
        <Route path="dashboard" element={<Overview />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="categories" element={<Categories />} />
        <Route path="sales" element={<SalesCustomers />} />
        {Object.keys(RESOURCES).filter((n) => !['categories', 'sales', 'customers'].includes(n)).map((n) => <Route key={n} path={n} element={<ResourcePage key={n} name={n} />} />)}
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
    </>)
}
