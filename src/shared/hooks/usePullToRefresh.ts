import { useEffect, useRef, useState } from 'react'

/**
 * P0-326 件1-7 下拉刷新手势（window 滚动容器顶部下拉）
 * 返回 pull（0~1.2 进度）与 refreshing；触发回调由调用方执行，执行完 refreshing 自动复位。
 * 手势只在 window.scrollY<=0 时接管；弹窗/Tab 栏/输入框触控不劫持。
 */
export function usePullToRefresh(onRefresh: () => void | Promise<void>) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const startYRef = useRef<number | null>(null)
  const pullRef = useRef(0)
  const refreshingRef = useRef(false)
  // 回调存 ref：effect 只挂载一次，调用方重渲染（store 变化等）不重复解绑
  const onRefreshRef = useRef(onRefresh)
  onRefreshRef.current = onRefresh

  useEffect(() => {
    const TRIGGER = 1 // pull>=1 松开触发
    const DISTANCE = 88 // 下拉 88px 达到满程
    const onStart = (e: TouchEvent) => {
      if (window.scrollY > 0) return
      const el = e.target as HTMLElement | null
      if (el?.closest?.('.modal-overlay, .app-tabbar, input, textarea, button, a')) return // P0-327：按钮/链接触控不武装下拉手势
      startYRef.current = e.touches[0].clientY
    }
    const onMove = (e: TouchEvent) => {
      if (startYRef.current == null) return
      const dy = e.touches[0].clientY - startYRef.current
      if (dy > 0 && window.scrollY <= 0) {
        if (dy > 10 && e.cancelable) e.preventDefault() // 接管顶部下拉，禁原生 overscroll 回弹
        pullRef.current = Math.min(1.2, dy / DISTANCE); 
        setPull(pullRef.current)
      } else {
        startYRef.current = null
        pullRef.current = 0
        setPull(0)
      }
    }
    const finish = () => {
      if (startYRef.current == null) return
      startYRef.current = null
      const p = pullRef.current
      pullRef.current = 0
      setPull(0)
      if (p >= TRIGGER && !refreshingRef.current) {
        refreshingRef.current = true
        setRefreshing(true)
        Promise.resolve(onRefreshRef.current()).finally(() => {
          refreshingRef.current = false
          setRefreshing(false)
        })
      }
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', finish)
    window.addEventListener('touchcancel', finish)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', finish)
      window.removeEventListener('touchcancel', finish)
    }
  }, [])

  return { pull, refreshing }
}
