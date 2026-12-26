import { useEffect, useState } from 'react'
import { Skeleton } from './ui'
// Openverse search limited to CC0 and public domain images; results are cached in the browser
// Set to true to show a public-domain web photo for products that have none of their own
const AUTO_WEB_PHOTOS = false
export default function Photo({ item, className }) {
  const key = `photo:${item.name}`
  const [src, setSrc] = useState(() => (AUTO_WEB_PHOTOS ? localStorage.getItem(key) : ''))
  const shown = item.image || src
  useEffect(() => {
    if (item.image || src !== null) return
    const q = encodeURIComponent(item.query || item.name)
    fetch(`https://api.openverse.org/v1/images/?q=${q}&license=cc0,pdm&page_size=1`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { const url = d.results[0]?.thumbnail || ''; if (url) localStorage.setItem(key, url); setSrc(url) })
      .catch(() => setSrc(''))
  }, [item.image])
  const box = className || 'h-24 w-24 shrink-0 rounded-xl'
  if (shown === null) return <Skeleton className={box} />
  if (!shown) return <div className={`${box} grid place-items-center bg-zinc-800 text-3xl`} aria-hidden="true">{item.name[0]}</div>
  return <img className={`${box} object-cover`} src={shown} alt={item.name} loading="lazy" onError={() => { localStorage.removeItem(key); setSrc('') }} />
}
