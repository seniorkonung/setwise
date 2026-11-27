import { useEffect, useLayoutEffect, useRef } from 'react'

// Страница поверх главного экрана — запись в истории браузера: системное «назад» закрывает её,
// а не приложение. Страницы открываются одна поверх другой: «назад» закрывает только ту, чья запись
// ушла из истории. Возвращает закрытие страницы
export function usePage(onClose: () => void) {
  const latest = useRef(onClose)
  useLayoutEffect(() => {
    latest.current = onClose
  })
  useEffect(() => {
    const depth = ((history.state?.depth as number | undefined) ?? 0) + 1
    history.pushState({ depth }, '')
    const onPop = () => {
      if (((history.state?.depth as number | undefined) ?? 0) < depth) latest.current()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return () => history.back()
}
