
import API_BASE_URL from "../config/api.js";
import { useEffect, useState } from "react";

const API_URL = `${API_BASE_URL}/api/flood/notifications`;

async function requestNotification(path = "", options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store"
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Notification request failed.");
  }

  return result;
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function FloodNotificationHistory() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [readError, setReadError] = useState("");
  const [message, setMessage] = useState("");
  const [checkCount, setCheckCount] = useState(0);
  const [readingId, setReadingId] = useState(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function checkNotifications() {
      setLoading(true);
      setHistoryError("");
      setGenerationError("");
      setReadError("");
      setMessage("");

      try {
        const result = await requestNotification("/generate", {
          method: "POST",
          signal
        });

        if (!signal.aborted) {
          setMessage(result.message);
        }
      } catch (error) {
        if (!signal.aborted) {
          setGenerationError(error.message);
        }
      }

      if (signal.aborted) return;

      try {
        const result = await requestNotification("", { signal });

        if (!signal.aborted) {
          setNotifications(result.notifications);
        }
      } catch (error) {
        if (!signal.aborted) {
          setHistoryError(error.message);
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    checkNotifications();

    return () => controller.abort();
  }, [checkCount]);

  async function markAsRead(id) {
    setReadingId(id);
    setReadError("");

    try {
      await requestNotification(`/${id}/read`, {
        method: "PATCH"
      });

      setNotifications(previous => previous.map(notification =>
        notification.id === id
          ? { ...notification, is_read: true }
          : notification
      ));
    } catch (error) {
      setReadError(error.message);
    } finally {
      setReadingId(null);
    }
  }

  const unreadCount = notifications.filter(item => !item.is_read).length;

  const visibleNotifications = showAll
    ? notifications
    : notifications.slice(0, 3);

  const statusMessage = message === "Notification already exists"
    ? "You're up to date."
    : message === "New flood risk notification created"
      ? "New alert saved."
      : message;

  return (
    <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 mt-6 mb-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-xl font-bold text-kwift-black">
            Flood Notification History
          </h3>

          {!loading && !historyError && (
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
              <span className={`rounded-full px-2.5 py-1 font-semibold ${unreadCount > 0 ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-600"}`}>
                {unreadCount} unread
              </span>

              <span className="text-kwift-grey">
                {notifications.length} saved (latest 100)
              </span>
            </div>
          )}
        </div>

        <button
          onClick={() => setCheckCount(previous => previous + 1)}
          disabled={loading || readingId !== null}
          className="bg-kwift-yellow text-kwift-black text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Checking..." : "Check Notifications"}
        </button>
      </div>

      {loading && (
        <p role="status" className="text-sm text-kwift-grey mt-4">
          Checking notifications...
        </p>
      )}

      {statusMessage && !loading && (
        <p role="status" className="text-xs text-kwift-grey mt-3">
          {statusMessage}
        </p>
      )}

      {generationError && (
        <p role="alert" className="bg-amber-50 text-amber-800 text-sm rounded-lg p-3 mt-3">
          Unable to check for new alerts: {generationError}
        </p>
      )}

      {historyError && (
        <p role="alert" className="bg-red-50 text-red-700 text-sm rounded-lg p-3 mt-3">
          {historyError}
        </p>
      )}

      {readError && (
        <p role="alert" className="bg-red-50 text-red-700 text-sm rounded-lg p-3 mt-3">
          {readError}
        </p>
      )}

      {!loading && !historyError && notifications.length === 0 && (
        <div className="bg-kwift-cream rounded-lg p-5 mt-4 text-center text-sm text-kwift-grey">
          No saved flood notifications.
        </div>
      )}

      {!loading && !historyError && notifications.length > 0 && (
        <div className="space-y-3 mt-4">
          {visibleNotifications.map(notification => (
            <article
              key={notification.id}
              className={`border rounded-xl p-4 sm:p-5 ${notification.is_read ? "border-kwift-border bg-white" : "border-amber-300 bg-amber-50"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`rounded-lg p-2 text-lg ${notification.is_read ? "bg-kwift-cream" : "bg-amber-100"}`}
                  >
                    🔔
                  </span>

                  <div className="min-w-0">
                    <h4 className="font-bold text-kwift-black">
                      {notification.title}
                    </h4>

                    <p className="text-xs text-kwift-grey mt-1">
                      {notification.location} · {formatDate(notification.prediction_start)} – {formatDate(notification.prediction_end)}
                    </p>
                  </div>
                </div>

                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${notification.is_read ? "bg-gray-100 text-gray-600" : "bg-amber-100 text-amber-800"}`}>
                  {notification.is_read ? "Read" : "Unread"}
                </span>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3 mt-4">
                <div>
                  <p className="text-xs text-kwift-grey">
                    Model score at creation
                  </p>

                  <p className="text-2xl font-bold tabular-nums text-kwift-black">
                    {Number(notification.risk_score).toFixed(2)}
                    <span className="text-xs font-normal text-kwift-grey">
                      {" "}/ 100
                    </span>
                  </p>
                </div>

                {!notification.is_read && (
                  <button
                    onClick={() => markAsRead(notification.id)}
                    disabled={readingId !== null}
                    className="bg-kwift-black text-white text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 disabled:opacity-50"
                  >
                    {readingId === notification.id ? "Saving..." : "Mark as Read"}
                  </button>
                )}
              </div>

              <details className="mt-3 text-xs text-kwift-grey">
                <summary className="cursor-pointer font-medium">
                  Alert details
                </summary>

                <p className="mt-2 leading-relaxed">
                  {notification.message}
                </p>

                <p className="mt-2">
                  Saved: {new Date(notification.created_at).toLocaleString("en-MY", {
                    timeZone: "Asia/Kuching"
                  })} (Malaysia time)
                </p>
              </details>
            </article>
          ))}

          {notifications.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAll(previous => !previous)}
              className="w-full border border-kwift-border rounded-lg px-4 py-2 text-sm font-semibold hover:bg-kwift-cream"
            >
              {showAll
                ? "Show fewer notifications"
                : `View all ${notifications.length} notifications`}
            </button>
          )}
        </div>
      )}

      <p className="text-xs text-kwift-grey mt-4 leading-relaxed">
        Historical experimental estimates, not current conditions or official flood warnings. Follow official updates.
      </p>
    </section>
  );
}

export default FloodNotificationHistory;
