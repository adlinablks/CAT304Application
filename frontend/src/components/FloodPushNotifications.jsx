import API_BASE_URL from "../config/api.js";
import { useState, useEffect } from "react";

const API_URL = `${API_BASE_URL}/api/flood/push`;

async function apiRequest(path, body) {
  const options = { credentials: "include" };
  if (body !== undefined) {
    options.method = "POST";
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`${API_URL}/${path}`, options);
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "Push notification request failed.");
  }
  return result;
}

function convertPublicKey(publicKey) {
  const padding = "=".repeat((4 - publicKey.length % 4) % 4);
  const base64 = (publicKey + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0));
}

function FloodPushNotifications() {
  const [registration, setRegistration] = useState(null);
  const [publicKey, setPublicKey] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const supported = window.isSecureContext &&
    "serviceWorker" in navigator && "PushManager" in window &&
    "Notification" in window;

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      if (!supported) {
        setLoading(false);
        return;
      }
      try {
        const existing = await navigator.serviceWorker.getRegistration("/");
        const worker = existing && (existing.active || existing.waiting || existing.installing);
        if (worker && new URL(worker.scriptURL).pathname !== "/flood-push-sw.js") {
          throw new Error("Another service worker is already registered.");
        }
        await navigator.serviceWorker.register("/flood-push-sw.js");
        const reg = await navigator.serviceWorker.ready;
        const key = await apiRequest("public-key");
        const subscription = await reg.pushManager.getSubscription();
        let subscribed = false;
        if (subscription) {
          const status = await apiRequest("status", { endpoint: subscription.endpoint });
          subscribed = status.subscribed;
        }
        if (!cancelled) {
          setRegistration(reg);
          setPublicKey(key.public_key);
          setEnabled(subscribed);
        }
      } catch (error) {
        if (!cancelled) setError(error.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    initialize();
    return () => { cancelled = true; };
  }, [supported]);

  async function enableNotifications() {
    setBusy(true);
    setError("");
    setMessage("");
    let newSubscription = null;
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Please allow notifications in your browser settings.");
      }
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertPublicKey(publicKey)
        });
        newSubscription = subscription;
      }
      await apiRequest("subscribe", subscription.toJSON());
      setEnabled(true);
      setMessage("Push notifications enabled.");
    } catch (error) {
      if (newSubscription) {
        try { await newSubscription.unsubscribe(); }
        catch { /* Expired subscriptions can be cleaned up later. */ }
      }
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function disableNotifications() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await apiRequest("unsubscribe", { endpoint: subscription.endpoint });
        setEnabled(false);
        await subscription.unsubscribe();
      }
      setEnabled(false);
      setMessage("Push notifications disabled.");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="shrink-0 bg-kwift-yellow/20 rounded-lg w-12 h-12 flex items-center justify-center text-xl" aria-hidden="true">🔔</div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-kwift-black">Flood Push Notifications</h3>
              {supported && (
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  !loading && enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                }`}>
                  {loading ? "Checking..." : !registration ? "Unavailable" : enabled ? "Enabled" : "Disabled"}
                </span>
              )}
            </div>
            <p className="text-sm text-kwift-grey mt-1">Receive risk alerts on this device.</p>
          </div>
        </div>
        {supported && (
          <button
            type="button"
            onClick={enabled ? disableNotifications : enableNotifications}
            disabled={loading || busy || !registration || !publicKey}
            className={`w-full sm:w-auto shrink-0 px-5 py-3 rounded-lg text-sm font-semibold transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kwift-black ${
              enabled ? "bg-kwift-black text-white" : "bg-kwift-yellow text-kwift-black"
            }`}
          >
            {busy ? "Processing..." : enabled ? "Disable Notifications" : "Enable Notifications"}
          </button>
        )}
      </div>
      {!supported && <p className="text-sm text-red-700 mt-3">Push notifications are not supported in this browser.</p>}
      {error && <p role="alert" className="bg-red-50 text-red-700 text-sm rounded-lg p-3 mt-3">{error}</p>}
      {message && <p role="status" className="text-green-700 text-sm mt-3">{message}</p>}
      <p className="text-xs text-kwift-grey mt-4 leading-relaxed">
        Experimental alerts, not official warnings. Browser permission required. Disable before switching accounts on a shared device.
      </p>
    </section>
  );
}

export default FloodPushNotifications;
