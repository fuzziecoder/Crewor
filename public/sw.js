/* Crewor Web Push Service Worker (graceful fallback when VAPID keys are absent) */
self.addEventListener("push", (event) => {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const title = payload.title || "Crewor";
    const options = {
      body: payload.body || "You have a new event update.",
      icon: "/brand/crewor-app-icon.svg",
      badge: "/brand/favicon.svg",
      data: { url: payload.url || "/notifications" },
    };
    event.waitUntil(self.registration.showNotification(title, options));
  } catch {
    // ignore malformed payloads
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/notifications";
  event.waitUntil(clients.openWindow(url));
});
