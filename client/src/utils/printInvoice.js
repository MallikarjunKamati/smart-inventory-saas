import { api } from '../services/api'
import { money } from './constants'
export async function printInvoice(r, fallbackName) {
  const w = window.open('', '_blank') // opened first so the browser doesn't block it
  if (!w) return window.alert('Allow pop-ups to print invoices.')
  try {
    const shop = await api.getShop(), d = w.document
    const add = (tag, text, style = '', parent = d.body) => { const el = d.createElement(tag); el.textContent = text; el.style.cssText = style; parent.append(el); return el }
    d.title = `Invoice ${r.invoice_no ?? r.id}`
    d.body.style.cssText = 'font-family:system-ui,sans-serif;max-width:640px;margin:24px auto;padding:0 16px'
    if (shop.logo) { const img = add('img', '', 'height:90px;width:90px;border-radius:50%;object-fit:cover'); img.src = shop.logo; await img.decode() }
    add('h1', shop.name || fallbackName, 'margin:8px 0')
    for (const line of [shop.address, shop.phone && `Phone: ${shop.phone}`, shop.email, shop.gstin && `GSTIN: ${shop.gstin}`]) if (line) add('div', line, 'white-space:pre-line')
    add('hr', '', 'margin:16px 0')
    add('h2', `Invoice #${r.invoice_no ?? r.id}`)
    add('p', `Date: ${r.date}`); add('p', `Customer: ${r.customer}`)
    const table = add('table', '', 'width:100%;border-collapse:collapse;margin-top:16px')
    const lines = r.items?.length ? r.items : [{ product: r.product, quantity: r.quantity, price: r.total / r.quantity }]
    const rows = [['Item', 'Quantity', 'Price', 'Amount'], ...lines.map((l) => [l.product, l.quantity, money(l.price), money(l.price * l.quantity)]), ['', '', 'Total', money(r.total)]]
    rows.forEach((cells, i) => {
      const tr = add('tr', '', '', table)
      cells.forEach((c) => add(i === 0 || i === rows.length - 1 ? 'th' : 'td', c, 'border-bottom:1px solid #ccc;padding:8px;text-align:left', tr))
    })
    w.print()
  } catch { w.close(); window.alert('Could not create the invoice. Please try again.') }
}
