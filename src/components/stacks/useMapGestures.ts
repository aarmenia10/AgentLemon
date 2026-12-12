import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { MapActions } from './StackMap'
import type { ItemKey } from '@/types/stack'

interface Point {
  x: number
  y: number
}
interface View extends Point {
  scale: number
}
const limit = (scale: number) => Math.min(2.5, Math.max(0.3, scale))
function gesture(points: Map<number, Point>) {
  const [a, b = a] = points.values()
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
  }
}

export function useMapGestures(
  container: RefObject<HTMLDivElement | null>,
  move: MapActions['move'],
  highlight: (id: string | null) => void,
) {
  const world = useRef<HTMLDivElement>(null)
  const view = useRef<View>({ scale: 0.8, x: 0, y: 0 })
  const frame = useRef(0)
  const focus = useRef<Point>({ x: 0, y: 0 })
  const goal = useRef(1)
  const transfer = useRef(move)
  useEffect(() => {
    transfer.current = move
  }, [move])

  // Update one composited layer without rendering the activity feed on every frame.
  const paint = useCallback((next: View) => {
    view.current = next
    if (world.current)
      world.current.style.transform = `translate(${next.x}px,${next.y}px) scale(${next.scale})`
  }, [])
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])
  const setView = useCallback(
    (next: View) => {
      stop()
      paint(next)
    },
    [stop, paint],
  )
  const zoom = useCallback(
    (factor: number, anchor: Point) => {
      goal.current = limit(
        (frame.current ? goal.current : view.current.scale) * factor,
      )
      focus.current = anchor
      if (frame.current) return
      const instant = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      function tick() {
        const anchor = focus.current
        const current = view.current
        const gap = goal.current - current.scale
        const scale =
          instant || Math.abs(gap) < 0.0005
            ? goal.current
            : current.scale + gap * 0.24
        const ratio = scale / current.scale
        paint({
          scale,
          x: anchor.x + (current.x - anchor.x) * ratio,
          y: anchor.y + (current.y - anchor.y) * ratio,
        })
        frame.current = scale === goal.current ? 0 : requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [paint],
  )

  useEffect(() => {
    if (!container.current) return
    const root = container.current
    const points = new Map<number, Point>()
    let drag:
      | {
          source: HTMLElement
          start: Point
          label: HTMLElement
          marker: HTMLElement
          moved: boolean
        }
      | undefined
    let suppress = false
    function clear() {
      drag?.source.removeAttribute('data-held')
      drag?.label.remove()
      drag?.marker.remove()
      drag = undefined
      highlight(null)
    }
    function cancel() {
      if (points.size) suppress = true
      points.clear()
      clear()
    }
    function wheel(e: WheelEvent) {
      if ((e.target as Element).closest('[data-overlay]')) return
      e.preventDefault()
      if (points.size) return
      const rect = root.getBoundingClientRect()
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1)
      if (delta)
        zoom(
          Math.exp(
            Math.max(
              -0.48,
              Math.min(0.48, -delta * (e.ctrlKey ? 0.009 : 0.002)),
            ),
          ),
          { x: e.clientX - rect.left, y: e.clientY - rect.top },
        )
    }
    function follow(e: PointerEvent) {
      if (!drag) return null
      const { label, marker, source, start } = drag
      const { clientX: x, clientY: y } = e
      if (Math.hypot(x - start.x, y - start.y) > 5) drag.moved = true
      marker.style.transform = `translate(${x - 6}px,${y - 6}px)`
      const left = Math.max(
        6,
        Math.min(innerWidth - label.offsetWidth - 6, x - label.offsetWidth / 2),
      )
      label.style.transform = `translate(${left}px,${y < 82 ? y + 24 : y - 76}px)`
      const hub = document
        .elementFromPoint(x, y)
        ?.closest<HTMLElement>('[data-hub]')?.dataset.hub
      const target = hub && hub !== source.dataset.from ? hub : null
      highlight(target)
      return target
    }
    // At fit scale a dot can be smaller than a fingertip. Prefer the closest one.
    function nearbyItem(e: PointerEvent) {
      let nearest: HTMLElement | null = null
      let distance = 22
      for (const node of root.querySelectorAll<HTMLElement>(
        '[data-item-key]',
      )) {
        const rect = node.getBoundingClientRect()
        const gap = Math.hypot(
          rect.left + rect.width / 2 - e.clientX,
          rect.top + rect.height / 2 - e.clientY,
        )
        if (gap < distance) {
          nearest = node
          distance = gap
        }
      }
      return nearest
    }
    function down(e: PointerEvent) {
      if (!points.size) suppress = false
      const target = e.target as Element
      if (
        e.button !== 0 ||
        points.size >= 2 ||
        target.closest('[data-overlay]')
      )
        return
      const source =
        target.closest<HTMLElement>('[data-item-key]') ??
        (e.pointerType === 'touch' && !target.closest('[data-node]')
          ? nearbyItem(e)
          : null)
      if (!points.size) {
        if (!source && target.closest('[data-node]')) return
      }
      stop()
      const start = { x: e.clientX, y: e.clientY }
      points.set(e.pointerId, start)
      ;(source ?? root).setPointerCapture(e.pointerId)
      if (points.size === 2) {
        suppress = true
        clear()
        return
      }
      if (!source) return
      const label = document.createElement('div')
      const marker = document.createElement('div')
      label.className = 'st-drag-label'
      marker.className = 'st-drag-point'
      label.textContent = source.dataset.name ?? ''
      label.setAttribute('aria-hidden', 'true')
      document.body.append(label, marker)
      source.dataset.held = ''
      drag = { source, start, label, marker, moved: false }
      follow(e)
    }
    function motion(e: PointerEvent) {
      if (!points.has(e.pointerId)) return
      const before = gesture(points)
      points.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (drag) {
        follow(e)
        return
      }
      const after = gesture(points)
      const current = view.current
      const scale = limit((current.scale * after.distance) / before.distance)
      const rect = root.getBoundingClientRect()
      const ratio = scale / current.scale
      paint({
        scale,
        x: after.x - rect.left + (current.x - before.x + rect.left) * ratio,
        y: after.y - rect.top + (current.y - before.y + rect.top) * ratio,
      })
    }
    function finish(e: PointerEvent) {
      if (!points.delete(e.pointerId) || !drag) return
      if (e.type !== 'pointerup') {
        cancel()
        return
      }
      const target = follow(e)
      const { source, moved } = drag
      suppress = moved
      clear()
      if (moved && target)
        transfer.current(
          source.dataset.itemKey as ItemKey,
          source.dataset.from || null,
          target,
          e.altKey,
        )
    }
    function click(e: MouseEvent) {
      if (suppress && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
      suppress = false
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') cancel()
    }
    const controller = new AbortController()
    const options = { signal: controller.signal }
    root.addEventListener('wheel', wheel, { ...options, passive: false })
    root.addEventListener('pointerdown', down, options)
    root.addEventListener('pointermove', motion, options)
    for (const type of [
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ] as const)
      root.addEventListener(type, finish, options)
    root.addEventListener('click', click, { ...options, capture: true })
    window.addEventListener('keydown', key, options)
    window.addEventListener('blur', cancel, options)
    return () => {
      controller.abort()
      stop()
      cancel()
    }
  }, [container, highlight, paint, stop, zoom])
  return { world, view, setView, zoom }
}
