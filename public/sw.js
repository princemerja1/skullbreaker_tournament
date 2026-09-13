// SkullBreaker Esports - Progressive Web App Service Worker
const CACHE_NAME = "skb-pwa-v1.3";

const STATIC_ASSETS = [
  "/",
  "/SB.webp?v=2",
  "/SkullBreaker.webp",
  "/favicon.ico",
  "/manifest.json",
];

// 1. Install event: pre-cache critical shell assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("PWA pre-cache warning:", err);
      });
    })
  );
  self.skipWaiting();
});

// 2. Activate event: clean up stale caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 3. Fetch event: Network-first for dynamic routes, cache-first for static media
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and cross-origin requests
  if (request.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  // Handle static assets (images, webp, svg, fonts) with Cache-First + Network Fallback
  if (
    url.pathname.endsWith(".webp") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".jpg") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".woff2")
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Handle pages / navigation with Network-First + Cache Fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match(request).then((cached) => {
            if (cached) return cached;
            return caches.match("/");
          });
        })
    );
    return;
  }
});

// 4. Push Notification Handler: Room ID, Password, Tournament Alerts, Admin Alerts
self.addEventListener("push", (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (_) {
      data = { title: "SkullBreaker Alert", body: event.data.text() };
    }
  }

  const title = data.title || "SkullBreaker Esports";
  const urgency = data.urgency || "normal";

  const options = {
    body: data.body || "New tournament update or room credentials available.",
    icon: data.icon || "/SkullBreaker.webp",
    badge: data.badge || "/SB.webp?v=2",
    tag: data.tag || `skb-push-${Date.now()}`,
    renotify: urgency === "critical",
    requireInteraction: urgency === "critical",
    vibrate: urgency === "critical" ? [200, 100, 200, 100, 200] : [100, 50, 100],
    data: {
      link: data.link || data.url || "/profile",
      timestamp: Date.now(),
    },
    actions: data.actions || [
      { action: "open", title: "View Details" },
      { action: "close", title: "Dismiss" },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// 5. Message Handler: Client-side triggered notifications (from PwaNotificationSubscriber)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SHOW_NOTIFICATION") {
    const payload = event.data.payload || {};
    const title = payload.title || "SkullBreaker Alert";
    const options = {
      body: payload.body || "",
      icon: payload.icon || "/SkullBreaker.webp",
      badge: payload.badge || "/SB.webp?v=2",
      tag: payload.tag || `skb-msg-${Date.now()}`,
      renotify: payload.urgency === "critical",
      requireInteraction: payload.urgency === "critical",
      vibrate: payload.urgency === "critical" ? [200, 100, 200, 100, 200] : [100, 50, 100],
      data: {
        link: payload.link || "/profile",
        timestamp: Date.now(),
      },
      actions: payload.actions || [
        { action: "open", title: "View Details" },
        { action: "close", title: "Dismiss" },
      ],
    };

    event.waitUntil(self.registration.showNotification(title, options));
  }
});

// 6. Notification Click Handler: Open Target Room / Tournament / Admin Page
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "close") {
    return;
  }

  const urlToOpen = event.notification.data?.link || "/profile";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      // Try to focus an existing window with the target path
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(urlToOpen) && "focus" in client) {
          return client.focus();
        }
      }

      // Try to navigate the most recently focused window, or open a new one
      if (windowClients.length > 0 && "navigate" in windowClients[0]) {
        return windowClients[0].focus().then((focused) => {
          return focused.navigate(urlToOpen);
        });
      }

      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
