// Minimal service worker: makes the app installable and shows push reminders once they are sent.
// It caches nothing on purpose, so a deploy is never hidden behind a stale copy.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
self.addEventListener("push", (e) => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.title || "resolutions", { body: d.body || "", data: { url: d.url || "/" }, icon: "/icon.svg" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(e.notification.data.url));
});
