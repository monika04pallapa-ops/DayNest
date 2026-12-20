self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL(event.notification.data?.path === '/calendar' ? '/calendar' : '/reminders', self.location.origin).href;
    const windows = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) { await client.navigate(url); return client.focus(); }
    }
    return self.clients.openWindow(url);
  })());
});
self.addEventListener('push', event => {
  let data; try { data=event.data.json(); } catch { return; }
  event.waitUntil(self.registration.showNotification(data.title || 'DayNest', {body:data.body || '',tag:data.tag, data:{path:data.path || '/reminders'},silent:!!data.silent}));
});
