import { ZodError } from 'zod'
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
export const notFound = (req, res) => res.status(404).json({ message: 'Not found.' })
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) { const i = err.issues[0]; return res.status(400).json({ message: `${i.path.join('.') || 'Request'}: ${i.message}` }) }
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message })
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That upload is too large.' })
  console.error(err)
  res.status(500).json({ message: 'Something went wrong. Please try again.' })
}
