import { useEffect, useLayoutEffect, useRef } from 'react'

// Страница поверх главного экрана — запись в истории браузера: системное «назад» закрывает её,
// а не приложение. Возвращает закрытие страницы
export function usePage(onClose: () => void) {
  const latest = useRef(onClose)
  useLayoutEffect(() => {
    latest.current = onClose
  })
  useEffect(() => {
    history.pushState({ page: true }, '')
    const onPop = () => latest.current()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return () => history.back()
}
