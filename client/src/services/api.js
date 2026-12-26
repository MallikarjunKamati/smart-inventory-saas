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
  categories: [{ id: 1, name: 'Grocery' }, { id: 2, name: 'Stationery' }, { id: 3, name: 'Snacks' }, { id: 4, name: 'Household' }],
  products: [
    {"id": 1, "name": "Basmati rice 5 kg", "category": "Grocery", "price": 620, "stock": 42, "reorder": 10, "query": "basmati rice"},
    {"id": 2, "name": "A4 notebook", "category": "Stationery", "price": 60, "stock": 6, "reorder": 25, "query": "notebook"},
    {"id": 3, "name": "Wheat flour 5 kg", "category": "Grocery", "price": 260, "stock": 30, "reorder": 8, "query": "wheat flour"},
    {"id": 4, "name": "Toor dal 1 kg", "category": "Grocery", "price": 160, "stock": 25, "reorder": 10, "query": "lentils"},
    {"id": 5, "name": "Sugar 1 kg", "category": "Grocery", "price": 48, "stock": 50, "reorder": 15, "query": "sugar"},
    {"id": 6, "name": "Sunflower oil 1 L", "category": "Grocery", "price": 145, "stock": 9, "reorder": 12, "query": "cooking oil bottle"},
    {"id": 7, "name": "Tea 500 g", "category": "Grocery", "price": 280, "stock": 18, "reorder": 6, "query": "tea leaves"},
    {"id": 8, "name": "Salt 1 kg", "category": "Grocery", "price": 28, "stock": 60, "reorder": 20, "query": "salt"},
    {"id": 9, "name": "Ball pen pack", "category": "Stationery", "price": 50, "stock": 40, "reorder": 15, "query": "ballpoint pens"},
    {"id": 10, "name": "Pencil box", "category": "Stationery", "price": 80, "stock": 22, "reorder": 10, "query": "pencils"},
    {"id": 11, "name": "Stapler", "category": "Stationery", "price": 95, "stock": 4, "reorder": 5, "query": "stapler"},
    {"id": 12, "name": "Biscuits", "category": "Snacks", "price": 30, "stock": 75, "reorder": 20, "query": "biscuits"},
    {"id": 13, "name": "Potato chips", "category": "Snacks", "price": 20, "stock": 90, "reorder": 30, "query": "potato chips"},
    {"id": 14, "name": "Chocolate bar", "category": "Snacks", "price": 40, "stock": 12, "reorder": 20, "query": "chocolate bar"},
    {"id": 15, "name": "Roasted peanuts", "category": "Snacks", "price": 55, "stock": 35, "reorder": 10, "query": "peanuts"},
    {"id": 16, "name": "Bath soap", "category": "Household", "price": 45, "stock": 48, "reorder": 15, "query": "soap bar"},
    {"id": 17, "name": "Detergent 1 kg", "category": "Household", "price": 130, "stock": 7, "reorder": 10, "query": "laundry detergent"},
    {"id": 18, "name": "Broom", "category": "Household", "price": 120, "stock": 14, "reorder": 5, "query": "broom"}],
  customers: [{ id: 1, name: 'Asha Stores', phone: '', email: '' }],
  suppliers: [{ id: 1, name: 'Metro Wholesale', phone: '', email: '' }],
  sales: [{ id: 1, customer: 'Asha Stores', product: 'A4 notebook', quantity: 20, total: 1200, date: '2026-12-18' }, { id: 2, customer: 'Asha Stores', product: 'Basmati rice 5 kg', quantity: 4, total: 2480, date: '2026-12-20' }],
  purchases: [], users: [],
})
const demo = () => {
  const d = seed(), t = new Date()
  ;[3, 5, 2, 6, 4, 7, 3, 5, 8, 4, 6].forEach((n, i) => {
    const m = new Date(t.getFullYear(), t.getMonth() - 11 + i, 1)
    const p = d.products[i % 2]
    d.sales.push({ id: 100 + i, customer: 'Asha Stores', product: p.name, quantity: n, total: n * p.price, date: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-12` })
  })
  return d
}
const dbs = {}
const db = () => (dbs[JSON.parse(localStorage.getItem('session') || '{}').business] ||= demo())
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 600))
const shopKey = (id = JSON.parse(localStorage.getItem('session') || '{}').business) => `shop:${id}`
const readShop = (id) => JSON.parse(localStorage.getItem(shopKey(id)) || '{}')
const demoName = (mode, body) => {
  const key = `user:${String(body.email).toLowerCase()}`
  if (mode === 'register' && body.name) localStorage.setItem(key, body.name)
  return localStorage.getItem(key) || body.name || String(body.email).split('@')[0]
}
export const api = {
  getShop: () => LIVE ? http.get('/business').then((r) => r.data) : wait(readShop()),
  saveShop: async (shop) => LIVE ? (await http.put('/business', shop)).data : (localStorage.setItem(shopKey(), JSON.stringify(shop)), wait(shop)),
  list: (n) => LIVE ? http.get(`/${n}`).then((r) => r.data) : wait(db()[n]),
  save: (n, row) => {
    if (LIVE) return (row.id ? http.put(`/${n}/${row.id}`, row) : http.post(`/${n}`, row)).then((r) => r.data)
    if (n === 'sales' && row.items) {
      const d = db(), lines = row.items.map((i) => ({ ...i, p: d.products.find((x) => x.id === i.product) }))
      const bad = lines.find((l) => !l.p || l.quantity > l.p.stock)
      if (bad) return Promise.reject(new Error(bad.p ? `Only ${bad.p.stock} of ${bad.p.name} in stock.` : 'Choose a product from the list.'))
      lines.forEach((l) => { l.p.stock -= l.quantity })
      const items = lines.map((l) => ({ product: l.p.name, category: l.p.category, quantity: l.quantity, price: l.price }))
      d.sales.push({ id: Date.now(), customer: row.customer, date: row.date, total: items.reduce((a, i) => a + i.price * i.quantity, 0), invoice_no: d.sales.length + 1, items,
        product: items.map((i) => (i.quantity > 1 ? `${i.product} × ${i.quantity}` : i.product)).join(', '), quantity: items.reduce((a, i) => a + i.quantity, 0) })
      return wait(row)
    }
    const list = db()[n]
    if (row.id) list[list.findIndex((x) => x.id === row.id)] = row
    else {
      const p = db().products.find((x) => x.id === row.product || x.name === row.product)
      if (p && row.product !== p.name && (n === 'sales' || n === 'purchases')) row = { ...row, product: p.name }
      if (p && n === 'sales' && row.quantity > p.stock) return Promise.reject(new Error(`Only ${p.stock} in stock.`))
      if (p) p.stock += n === 'sales' ? -row.quantity : row.quantity
      list.push({ ...row, id: Date.now() })
    }
    return wait(row)
  },
  remove: (n, id) => LIVE ? http.delete(`/${n}/${id}`) : wait((db()[n] = db()[n].filter((x) => x.id !== id))),
  auth: (mode, body) => LIVE ? http.post(`/auth/${mode}`, body).then((r) => r.data) : wait({ token: 'demo', user: { name: demoName(mode, body), role: 'Admin' }, businesses: [['b1', 'Main shop'], ['b2', 'Second shop']].map(([id, name]) => ({ id, name: readShop(id).name || name })) }),
}
