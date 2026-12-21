import axios from 'axios'
export const LIVE = !!import.meta.env.VITE_API_URL
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL })
http.interceptors.request.use((c) => {
  const s = JSON.parse(localStorage.getItem('session') || 'null')
  if (s) { c.headers.Authorization = `Bearer ${s.token}`; c.headers['X-Business-Id'] = s.business }
  return c
})
// Demo data, used only when VITE_API_URL is empty. Resets on refresh.
const seed = () => ({
  categories: [{ id: 1, name: 'Grocery' }, { id: 2, name: 'Stationery' }],
  products: [{ id: 1, name: 'Basmati rice 5 kg', category: 'Grocery', price: 620, stock: 42, reorder: 10 }, { id: 2, name: 'A4 notebook', category: 'Stationery', price: 60, stock: 6, reorder: 25 }],
  customers: [{ id: 1, name: 'Asha Stores', phone: '', email: '' }],
  suppliers: [{ id: 1, name: 'Metro Wholesale', phone: '', email: '' }],
  sales: [{ id: 1, customer: 'Asha Stores', product: 'A4 notebook', quantity: 20, total: 1200, date: '2026-12-18' }, { id: 2, customer: 'Asha Stores', product: 'Basmati rice 5 kg', quantity: 4, total: 2480, date: '2026-12-20' }],
  purchases: [], users: [],
})
const dbs = {}
const db = () => (dbs[JSON.parse(localStorage.getItem('session') || '{}').business] ||= seed())
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 600))
export const api = {
  list: (n) => LIVE ? http.get(`/${n}`).then((r) => r.data) : wait(db()[n]),
  save: (n, row) => {
    if (LIVE) return (row.id ? http.put(`/${n}/${row.id}`, row) : http.post(`/${n}`, row)).then((r) => r.data)
    const list = db()[n]
    if (row.id) list[list.findIndex((x) => x.id === row.id)] = row
    else {
      const p = db().products.find((x) => x.name === row.product)
      if (p && n === 'sales' && row.quantity > p.stock) return Promise.reject(new Error(`Only ${p.stock} in stock.`))
      if (p) p.stock += n === 'sales' ? -row.quantity : row.quantity
      list.push({ ...row, id: Date.now() })
    }
    return wait(row)
  },
  remove: (n, id) => LIVE ? http.delete(`/${n}/${id}`) : wait((db()[n] = db()[n].filter((x) => x.id !== id))),
  auth: (mode, body) => LIVE ? http.post(`/auth/${mode}`, body).then((r) => r.data) : wait({ token: 'demo', user: { name: body.name || body.email, role: 'Admin' }, businesses: [{ id: 'b1', name: 'Main shop' }, { id: 'b2', name: 'Second shop' }] }),
}
