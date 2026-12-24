export const money = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)
const f = (key, label, type = 'text', from) => ({ key, label, type, from })
const contact = [f('name', 'Name'), f('phone', 'Phone', 'tel'), f('email', 'Email', 'email')]
const trade = (party, from) => [f(party, party === 'customer' ? 'Customer' : 'Supplier', 'select', from), f('product', 'Product', 'select', 'products'), f('quantity', 'Quantity', 'number'), f('total', 'Total', 'money'), f('date', 'Date', 'date')]
export const RESOURCES = {
  products: { title: 'Products', fields: [f('image', 'Photo', 'image'), f('name', 'Name'), f('category', 'Category', 'select', 'categories'), f('price', 'Price', 'money'), f('stock', 'In stock', 'number'), f('reorder', 'Reorder at', 'number')] },
  categories: { title: 'Categories', fields: [f('name', 'Name')] },
  stock: { title: 'Stock', source: 'products', readOnly: true, fields: [f('name', 'Product'), f('stock', 'In stock', 'number'), f('reorder', 'Reorder at', 'number')] },
  purchases: { title: 'Purchases', fields: trade('supplier', 'suppliers'), appendOnly: true },
  sales: { title: 'Sales', fields: trade('customer', 'customers'), appendOnly: true },
  invoices: { title: 'Invoices', source: 'sales', readOnly: true, fields: trade('customer', 'customers') },
  customers: { title: 'Customers', fields: contact },
  suppliers: { title: 'Suppliers', fields: contact },
  users: { title: 'Users', fields: [f('name', 'Name'), f('email', 'Email', 'email'), f('role', 'Role', 'select', ['Admin', 'Manager', 'Employee'])] },
}
const all = ['dashboard', 'products', 'categories', 'stock', 'purchases', 'sales', 'invoices', 'suppliers', 'analytics']
export const ACCESS = { Admin: [...all, 'users', 'settings'], Manager: all, Employee: ['dashboard', 'products', 'stock', 'sales', 'invoices'] }
export const LABELS = { sales: 'Sales & Customers' }
