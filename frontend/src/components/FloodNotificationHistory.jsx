import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/flood/notifications";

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

function FloodNotificationHistory({ refreshCount = 0 }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [readError, setReadError] = useState("");
  const [message, setMessage] = useState("");
  const [checkCount, setCheckCount] = useState(0);
  const [readingId, setReadingId] = useState(null);

  // Check for new alerts on page entry or prediction refresh,
  // then retrieve saved history even if the weather request fails.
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
        if (!signal.aborted) setMessage(result.message);
      } catch (error) {
        if (!signal.aborted) setGenerationError(error.message);
      }

      if (signal.aborted) return;

      try {
        const result = await requestNotification("", { signal });
        if (!signal.aborted) setNotifications(result.notifications);
      } catch (error) {
        if (!signal.aborted) setHistoryError(error.message);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    checkNotifications();
    return () => controller.abort();
  }, [refreshCount, checkCount]);

  async function markAsRead(id) {
    setReadingId(id);
    setReadError("");

    try {
      await requestNotification(`/${id}/read`, { method: "PATCH" });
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

  return (
    <section className="bg-white border border-kwift-border rounded-xl p-7 mt-6 mb-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h3 className="text-xl font-bold text-kwift-black">
            Flood Notification History
          </h3>
          {!loading && !historyError && (
            <p className="text-sm text-kwift-grey mt-2">
              {unreadCount} unread | {notifications.length} saved (latest 100)
            </p>
          )}
        </div>
        <button
          onClick={() => setCheckCount(previous => previous + 1)}
          disabled={loading || readingId !== null}
          className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
        >
          {loading ? "Checking..." : "Check Notifications"}
        </button>
      </div>

      <p className="text-sm text-kwift-grey mt-3">
        Saved experimental risk alerts for Kuching. New alerts are checked
        when you open or refresh this page. These are not official flood warnings.
      </p>

      {loading && <p role="status" className="text-sm text-kwift-grey mt-5">Checking for new alerts and loading notification history...</p>}
      {message && !loading && <p role="status" className="text-sm text-kwift-grey mt-4">{message}</p>}
      {generationError && <p role="alert" className="bg-amber-50 text-amber-800 rounded-lg p-3 mt-4">Unable to check for new alerts: {generationError}</p>}
      {historyError && <p role="alert" className="bg-red-50 text-red-700 rounded-lg p-3 mt-4">{historyError}</p>}
      {readError && <p role="alert" className="bg-red-50 text-red-700 rounded-lg p-3 mt-4">{readError}</p>}

      {!loading && !historyError && notifications.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-6 mt-5 text-center">
          <p className="font-semibold">No saved flood notifications</p>
          <p className="text-sm text-kwift-grey mt-2">
            Elevated-risk alerts will appear here when detected.
          </p>
        </div>
      )}

      {!loading && !historyError && notifications.length > 0 && (
        <div className="space-y-4 mt-5">
          {notifications.map(notification => (
            <article
              key={notification.id}
              className={`border rounded-xl p-5 ${notification.is_read
                ? "border-kwift-border bg-white"
                : "border-amber-300 bg-amber-50"}`}
            >
              <div className="flex flex-wrap justify-between items-start gap-3">
                <h4 className="font-bold text-kwift-black">{notification.title}</h4>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${notification.is_read
                  ? "bg-gray-100 text-gray-600"
                  : "bg-amber-100 text-amber-800"}`}>
                  {notification.is_read ? "Read" : "Unread"}
                </span>
              </div>
              <p className="text-sm text-kwift-grey mt-3 leading-6">{notification.message}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-sm">
                <div>
                  <p className="text-kwift-grey">Model risk score at creation</p>
                  <p className="font-semibold">{Number(notification.risk_score).toFixed(2)} / 100</p>
                </div>
                <div>
                  <p className="text-kwift-grey">Prediction period</p>
                  <p className="font-semibold">{formatDate(notification.prediction_start)} - {formatDate(notification.prediction_end)}</p>
                </div>
              </div>
              <p className="text-xs text-kwift-grey mt-4">
                Saved: {new Date(notification.created_at).toLocaleString("en-MY", { timeZone: "Asia/Kuching" })} (Malaysia time)
              </p>
              {!notification.is_read && (
                <button
                  onClick={() => markAsRead(notification.id)}
                  disabled={readingId !== null}
                  className="mt-4 bg-kwift-black text-white font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
                >
                  {readingId === notification.id ? "Saving..." : "Mark as Read"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
      <p className="text-xs text-kwift-grey mt-5">
        History records the risk estimate at the time of creation, not current conditions.
        Refer to official authorities for current flood warnings.
      </p>
    </section>
  );
}

export default FloodNotificationHistory;
