// One entry per product line, so charts count every product in a multi-product sale
export const lineItems = (sales) => sales.flatMap((s) => s.items?.length
  ? s.items.map((i) => ({ ...i, total: i.price * i.quantity, date: s.date }))
  : [{ product: s.product, category: s.category, quantity: s.quantity, total: s.total, date: s.date }])
