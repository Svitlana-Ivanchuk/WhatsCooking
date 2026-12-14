import { useLayoutEffect } from 'react'

/**
 * Stops the page behind a modal from scrolling while the calling component is mounted.
 * The scroll position stays as it is; the scrollbar's width is kept as padding, so the layout does not jump.
 */
export function useScrollLock() {
  useLayoutEffect(() => {
    const root = document.documentElement
    const scrollbarWidth = window.innerWidth - root.clientWidth
    const previous = { overflow: root.style.overflow, paddingRight: root.style.paddingRight }

    root.style.overflow = 'hidden'
    if (scrollbarWidth > 0) root.style.paddingRight = `${scrollbarWidth}px`

    return () => {
      root.style.overflow = previous.overflow
      root.style.paddingRight = previous.paddingRight
    }
  }, [])
}
