import API_BASE_URL from "../config/api.js";
import { useState, useEffect } from "react";
import FloodAlert from "../components/FloodAlert";
import FloodPushNotifications from "../components/FloodPushNotifications";
import FloodNotificationHistory from "../components/FloodNotificationHistory";

const API_URL = `${API_BASE_URL}/api/flood/live`;

function formatDate(date, short = false) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(short ? {} : { year: "numeric" })
  });
}

function WeatherCard({ icon, label, value, unit }) {
  return (
    <div className="rounded-lg bg-kwift-cream p-4 min-w-0">
      <span className="text-2xl" aria-hidden="true">{icon}</span>
      <p className="text-xs text-kwift-grey mt-2">{label}</p>
      <p className="text-xl font-bold mt-1 tabular-nums">
        {value}<span className="text-sm font-medium text-kwift-grey">{unit}</span>
      </p>
    </div>
  );
}

function RainfallChart({ forecast, source }) {
  const maximum = Math.max(0, ...forecast.map(day => day.rainfall_mm));
  const axisMax = Math.max(5, Math.ceil(maximum / 5) * 5);
  const ticks = [axisMax, axisMax / 2, 0];

  return (
    <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 min-w-0">
      <h3 className="text-xl font-bold">7-Day Rainfall Forecast</h3>
      <p className="text-sm text-kwift-grey mt-1">Expected daily rainfall (mm)</p>
      <div className="overflow-x-auto mt-3 pt-6 pb-2">
        <div className="min-w-[350px] flex gap-3">
          <div aria-hidden="true" className="h-40 shrink-0 flex flex-col justify-between text-xs text-kwift-grey tabular-nums text-right">
            {ticks.map(tick => <span key={tick}>{tick}</span>)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="relative h-40">
              <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                {ticks.map(tick => <div key={tick} className="border-t border-kwift-border" />)}
              </div>
              <div className="relative h-full grid grid-cols-7 gap-2 sm:gap-3 items-end">
                {forecast.map(day => (
                  <div key={day.date} className="h-full flex items-end justify-center" title={`${formatDate(day.date)}: ${day.rainfall_mm.toFixed(1)} mm`}>
                    <div className="relative w-7 sm:w-10 max-w-full rounded-t-md bg-kwift-yellow" style={{ height: `${Math.max(0, day.rainfall_mm) / axisMax * 100}%` }}>
                      <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 text-xs font-semibold tabular-nums whitespace-nowrap">{day.rainfall_mm.toFixed(1)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-7 gap-2 sm:gap-3 mt-3 text-center">
              {forecast.map(day => <span key={day.date} className="text-xs text-kwift-grey whitespace-nowrap">{formatDate(day.date, true)}</span>)}
            </div>
          </div>
        </div>
      </div>
      <p className="text-xs text-kwift-grey mt-4">Source: {source}</p>
    </section>
  );
}

function FloodPrediction({ onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPrediction() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(API_URL, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "Unable to retrieve prediction.");
        }
        if (!controller.signal.aborted) setData(result);
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchPrediction();
    return () => controller.abort();
  }, [refreshCount]);

  const elevated = data?.prediction === 1;

  return (
    <div className="min-h-screen bg-kwift-cream">
      <header className="bg-kwift-black text-white px-4 sm:px-8 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">KWIFT</h1>
            <p className="text-sm text-gray-300">Flood Monitoring</p>
          </div>
          <button onClick={onBack} className="bg-kwift-yellow text-kwift-black px-5 py-2 rounded-lg font-semibold hover:opacity-90">
            Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <section className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-3xl font-bold">Flood Prediction</h2>
            <p className="text-kwift-grey mt-2 text-sm">📍 Kuching, Sarawak</p>
          </div>
          <button onClick={() => setRefreshCount(previous => previous + 1)} disabled={loading} className="bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg hover:opacity-90 disabled:opacity-50">
            {loading ? "Loading..." : "↻ Refresh Prediction"}
          </button>
        </section>

        {loading && (
          <div role="status" className="bg-white border border-kwift-border rounded-xl p-8 text-center text-kwift-grey mb-6">
            Retrieving weather and flood risk estimate...
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-5 mb-6">
            <h3 className="font-bold text-red-700">Prediction unavailable</h3>
            <p className="text-sm text-red-700 mt-2">{error}</p>
            <p className="text-sm text-red-700 mt-1">Check your connection and try refreshing.</p>
          </div>
        )}

        {!loading && !error && data && (
          <>
            <FloodAlert key={refreshCount} data={data} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
              <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xl font-bold">7-Day Flood Risk</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${elevated ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-700"}`}>
                    {data.risk_level}
                  </span>
                </div>
                <p className="text-xs text-kwift-grey mt-2">Experimental model score</p>
                <p className="text-5xl font-bold tracking-tight mt-4 tabular-nums">
                  {data.risk_score.toFixed(2)}<span className="text-lg font-medium text-kwift-grey tracking-normal"> / 100</span>
                </p>
                <div className="relative mt-5 h-3 bg-gray-200 rounded-full" role="meter" aria-label="Experimental flood risk score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.risk_score}>
                  <div className={`h-full rounded-full ${elevated ? "bg-amber-500" : "bg-green-500"}`} style={{ width: `${data.risk_score}%` }} />
                  <div aria-hidden="true" className="absolute top-[-3px] bottom-[-3px] w-0.5 bg-kwift-black" style={{ left: `${data.threshold * 100}%` }} />
                </div>
                <p className="text-xs text-kwift-grey mt-3">Threshold: {data.threshold * 100}/100</p>
                <div className="mt-5 pt-4 border-t border-kwift-border">
                  <p className="text-xs text-kwift-grey">Prediction period</p>
                  <p className="font-semibold text-sm mt-1">{formatDate(data.prediction_start)} – {formatDate(data.prediction_end)}</p>
                  <p className="text-xs text-kwift-grey mt-2">Model: {data.model}</p>
                </div>
              </section>

              <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6">
                <h3 className="text-xl font-bold">Weather Conditions</h3>
                <p className="text-xs text-kwift-grey mt-2">Based on {formatDate(data.reference_date)}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                  <WeatherCard icon="🌡️" label="Temperature" value={data.weather_inputs.Temperature_C.toFixed(2)} unit=" °C" />
                  <WeatherCard icon="💧" label="Humidity" value={data.weather_inputs.Humidity_pct.toFixed(2)} unit="%" />
                  <WeatherCard icon="💨" label="Est. wind speed" value={data.weather_inputs.Wind_Speed_ms.toFixed(2)} unit=" m/s" />
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5 mb-5">
              <RainfallChart forecast={data.rainfall_forecast} source={data.weather_source} />
              <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6">
                <h3 className="text-xl font-bold">Recent Rainfall</h3>
                <p className="text-sm text-kwift-grey mt-1">Daily average</p>
                <div className="divide-y divide-kwift-border mt-3">
                  {[3, 7, 14].map(days => (
                    <div key={days} className="flex items-center justify-between gap-3 py-4">
                      <span className="text-sm text-kwift-grey">Past {days} days</span>
                      <span className="font-bold text-lg tabular-nums">{data.weather_inputs[`Rainfall_${days}day`].toFixed(2)} <span className="text-xs font-normal text-kwift-grey">mm/day</span></span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
              <h3 className="font-semibold text-sm">Important Notice</h3>
              <p className="text-sm text-kwift-grey mt-2 leading-relaxed">{data.disclaimer}</p>
              <p className="text-sm text-kwift-grey mt-1 leading-relaxed">Scores are not confirmed flood probabilities. Lower risk does not guarantee safety. Follow official flood warnings.</p>
            </section>
          </>
        )}

        <FloodPushNotifications />
        <FloodNotificationHistory refreshCount={refreshCount} />

        <footer className="text-center text-xs text-kwift-grey mt-10 pb-4">© 2026 KWIFT</footer>
      </main>
    </div>
  );
}

export default FloodPrediction;
