
import { precacheAndRoute } from "@vite-pwa/workbox-swkit/precaching";

// Cache the application files generated during the build.
precacheAndRoute(self.__WB_MANIFEST);


// Receive browser push messages
self.addEventListener("push", (event) => {

  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }

  const title =
    payload.title || "KWIFT Notification";

  const options = {
    body: payload.body ||
      "Open KWIFT to view the latest flood risk information.",

    tag: payload.tag || "kwift-flood",

    data: {
      url: "/"
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );

});


// Handle notification clicks
self.addEventListener("notificationclick", (event) => {

  event.notification.close();

  event.waitUntil(

    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(async (clients) => {

      // Focus an existing KWIFT window
      for (const client of clients) {

        if (
          new URL(client.url).origin === self.location.origin
          && "focus" in client
        ) {
          return client.focus();
        }

      }

      // Open KWIFT if no existing window is found
      return self.clients.openWindow("/");

    })

  );

});
