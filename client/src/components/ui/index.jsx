import { useCallback, useEffect, useState } from 'react'
export const Skeleton = ({ className = 'h-5 w-full' }) => <div className={`animate-pulse motion-reduce:animate-none rounded bg-slate-200 ${className}`} />
export const TableSkeleton = () => <div className="card space-y-4" aria-label="Loading">{[...Array(6)].map((_, i) => <Skeleton key={i} />)}</div>
export const Problem = ({ error, retry }) => <div className="card" role="alert">Couldn't load this. {error.message} <button className="underline" onClick={retry}>Try again</button></div>
export function useLoad(fn, key) {
  const [state, set] = useState({ loading: true })
  const load = useCallback(() => fn().then((data) => set({ data, key })).catch((error) => set({ error, key })), [key])
  useEffect(() => { set({ loading: true }); load() }, [load])
  return { ...state, loading: state.loading || state.key !== key, reload: load }
}
