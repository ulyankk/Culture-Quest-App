import { useEffect, useRef, type ReactNode } from 'react'

// Measure the stationary wrapper so the tilted surface cannot affect pointer coordinates.
export default function CardMotion({ children, className = '' }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current!
    const allowed = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let frame = 0
    const reset = () => {
      cancelAnimationFrame(frame)
      el.dataset.active = 'false'
      for (const name of ['--rx', '--ry', '--mx', '--my']) el.style.removeProperty(name)
    }
    const move = (event: PointerEvent) => {
      if (!allowed.matches || event.pointerType !== 'mouse') return
      const rect = el.getBoundingClientRect()
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        el.dataset.active = 'true'
        el.style.setProperty('--rx', `${(0.5 - y) * 10}deg`)
        el.style.setProperty('--ry', `${(x - 0.5) * 12}deg`)
        el.style.setProperty('--mx', `${x * 100}%`)
        el.style.setProperty('--my', `${y * 100}%`)
      })
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', reset)
    el.addEventListener('pointercancel', reset)
    window.addEventListener('blur', reset)
    allowed.addEventListener('change', reset)
    return () => {
      reset()
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', reset)
      el.removeEventListener('pointercancel', reset)
      window.removeEventListener('blur', reset)
      allowed.removeEventListener('change', reset)
    }
  }, [])
  return <div ref={root} className={`card-motion ${className}`}><div className="card-motion-surface">{children}</div></div>
}
