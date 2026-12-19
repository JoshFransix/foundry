import { type RefObject, useEffect, useState } from 'react'

/** False while the tab is hidden or the element is scrolled out of view. */
export function useCanvasActive(ref: RefObject<HTMLElement | null>): boolean {
  const [visible, setVisible] = useState(true)
  const [onScreen, setOnScreen] = useState(true)

  useEffect(() => {
    const onVisibility = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry?.isIntersecting ?? true),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  return visible && onScreen
}
