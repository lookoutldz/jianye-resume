import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Section } from './model'

type Drag = {
  pointer: number
  handle: HTMLButtonElement
  from: number
  startY: number
  x: number
  y: number
  to: number
  frame: number
  active: boolean
}
type Indicator = { from: number, to: number, top: number, left: number, width: number }

function destination(drag: Drag, scroll: HTMLElement) {
  const bounds = scroll.getBoundingClientRect()
  if (drag.x < bounds.left || drag.x > bounds.right || drag.y < bounds.top || drag.y > bounds.bottom) return -1

  // Expanded sections can be taller than the viewport. Use their header as
  // the upward target and allow dropping anywhere below it to insert after.
  const handles = scroll.querySelectorAll('.sort-handle')
  let to = drag.from
  handles.forEach((handle, i) => {
    const rect = handle.getBoundingClientRect()
    if (i < drag.from && drag.y <= rect.bottom) to = Math.min(to, i)
    if (i > drag.from && drag.y >= rect.top) to = i
  })
  return to
}

export function useSectionSort(sections: Section[], shift: (from:number, to:number) => void) {
  const drag = useRef<Drag | null>(null)
  const [indicator, setIndicator] = useState<Indicator | null>(null)
  const [announcement, announce] = useState('')

  function cancel() {
    const current = drag.current
    if (!current) return
    drag.current = null
    cancelAnimationFrame(current.frame)
    if (current.handle.hasPointerCapture(current.pointer)) current.handle.releasePointerCapture(current.pointer)
    setIndicator(null)
  }

  useEffect(() => {
    function escape(event: globalThis.KeyboardEvent) {
      if (drag.current && event.key === 'Escape') cancel()
    }
    window.addEventListener('keydown', escape)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', escape)
      window.removeEventListener('blur', cancel)
      cancel()
    }
  }, [sections])

  function commit(from:number, to:number, handle:HTMLButtonElement) {
    if (from === to || to < 0 || to >= sections.length) return
    shift(from, to)
    announce((sections[from].title || '自定义模块') + '已移至第 ' + (to+1) + ' 位')
    requestAnimationFrame(() => {
      handle.focus({preventScroll:true})
      handle.scrollIntoView({block:'nearest'})
    })
  }

  function track(current: Drag, scroll: HTMLElement) {
    const bounds = scroll.getBoundingClientRect()
    const nearTop = current.y - bounds.top
    const nearBottom = bounds.bottom - current.y
    const distance = Math.min(nearTop, nearBottom)
    const inside = distance >= 0 && current.x >= bounds.left && current.x <= bounds.right
    const previous = scroll.scrollTop
    if (inside && distance < 52) {
      scroll.scrollTop += (nearTop < nearBottom ? -1 : 1) * Math.ceil((52-distance)/4)
    }
    current.to = destination(current,scroll)
    const rect = current.handle.closest('.panel')!.getBoundingClientRect()
    const width = Math.min(210, rect.width * .57)
    setIndicator({ from:current.from, to:current.to, top:current.y, left:rect.right-width, width })
    if (previous !== scroll.scrollTop) current.frame = requestAnimationFrame(() => track(current,scroll))
  }

  function handleProps(i:number) {
    const title = sections[i].title || '自定义模块'
    return {
      className:'icon sort-handle',
      title:'拖动排序，或按 ↑ ↓ 移动',
      'aria-label':'调整' + title + '顺序',
      'aria-keyshortcuts':'ArrowUp ArrowDown',
      onKeyDown(e:KeyboardEvent<HTMLButtonElement>) {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
        e.preventDefault()
        if (!drag.current) commit(i, i + (e.key === 'ArrowUp' ? -1 : 1), e.currentTarget)
      },
      onPointerDown(e:PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0 || drag.current) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { pointer:e.pointerId, handle:e.currentTarget, from:i, to:i,
          startY:e.clientY, y:e.clientY, x:e.clientX, active:false, frame:0 }
      },
      onPointerMove(e:PointerEvent<HTMLButtonElement>) {
        const current = drag.current
        if (current?.pointer !== e.pointerId) return
        if (!current.active && Math.abs(e.clientY-current.startY) < 5) return
        current.active = true
        current.x = e.clientX
        current.y = e.clientY
        cancelAnimationFrame(current.frame)
        track(current, e.currentTarget.closest<HTMLElement>('.edit-scroll')!)
      },
      onPointerUp(e:PointerEvent<HTMLButtonElement>) {
        const current = drag.current
        if (current?.pointer !== e.pointerId) return
        cancel()
        if (current.active) commit(current.from,current.to,current.handle)
      },
      onPointerCancel:cancel,
      onLostPointerCapture:cancel,
    }
  }

  function marker(i:number) {
    if (!indicator || indicator.to < 0) return ''
    if (indicator.from === i) return 'sort-source'
    if (indicator.to !== i) return ''
    return indicator.to < indicator.from ? 'sort-before' : 'sort-after'
  }

  return { handleProps, indicator, marker, announcement }
}
