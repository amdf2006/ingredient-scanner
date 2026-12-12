// 자기 자신을 지우는 서비스 워커.
// 예전 버전이 브라우저에 옛날 앱을 붙잡고 있던 문제를 없애기 위해
// 모든 저장분을 지우고, 등록을 해제하고, 열린 페이지를 새로고침함.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.map((k) => caches.delete(k)))
    await self.registration.unregister()
    const clients = await self.clients.matchAll({ type: 'window' })
    clients.forEach((c) => c.navigate(c.url))
  })())
})
