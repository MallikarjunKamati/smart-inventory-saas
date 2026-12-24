// Shrinks a chosen picture so it stays small enough to store
export async function shrink(file, max, type) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) })
  const ctx = c.getContext('2d')
  if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height) }
  ctx.drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL(type, 0.8)
}
