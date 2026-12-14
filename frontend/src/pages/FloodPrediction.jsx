import FloodPushNotifications from "../components/FloodPushNotifications";
import { useState, useEffect } from "react";
import FloodAlert from "../components/FloodAlert";
import FloodNotificationHistory from "../components/FloodNotificationHistory";

const API_URL = "http://localhost:5000/api/flood/live";

function FloodPrediction({ onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  // Retrieve live prediction from Flask
  useEffect(() => {
    const controller = new AbortController();

    async function fetchPrediction() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(API_URL, {
          signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to retrieve prediction."
          );
        }

        setData(result);

      } catch (error) {
        if (error.name !== "AbortError") {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPrediction();

    return () => controller.abort();
  }, [refreshCount]);

  // Refresh prediction
  function handleRefresh() {
    setRefreshCount((previous) => previous + 1);
  }

  // Format dates
  function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString(
      "en-GB",
      {
        day: "numeric",
        month: "short",
        year: "numeric"
      }
    );
  }

  // Calculate rainfall chart scale
  const maxRainfall = data
    ? Math.max(
        1,
        ...data.rainfall_forecast.map(
          (day) => day.rainfall_mm
        )
      )
    : 1;

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
      <header className="bg-white border-b border-kwift-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap gap-4 justify-between items-center">

          <div>
            <h1 className="text-3xl font-bold text-kwift-black">
              KWIFT<span className="text-kwift-yellow">.</span>
            </h1>

            <p className="text-xs text-kwift-grey mt-1">
              Kuching Water Infrastructure & Flood Tracking
            </p>
          </div>

          <button
            onClick={onBack}
            className="bg-kwift-black text-white px-5 py-2 rounded-lg hover:opacity-80 transition"
          >
            Back to Dashboard
          </button>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">

        {/* Page Heading */}
        <section className="mb-8">

          <p className="text-sm font-semibold text-kwift-red uppercase tracking-widest">
            Flood Monitoring
          </p>

          <h2 className="text-3xl md:text-4xl font-bold text-kwift-black mt-3">
            Flood Prediction
          </h2>

          <p className="text-kwift-grey mt-3">
            Monitor experimental flood risk estimates and
            upcoming rainfall forecasts for Kuching, Sarawak.
          </p>

          <button
            onClick={handleRefresh}
            disabled={loading}
            className="mt-5 bg-kwift-yellow text-kwift-black font-semibold px-5 py-2 rounded-lg hover:opacity-80 transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Prediction"}
          </button>

        </section>

        {/* Loading Message */}
        {loading && (
          <div className="bg-white border border-kwift-border rounded-xl p-10 text-center">
            <p className="text-kwift-grey">
              Retrieving weather data and generating prediction...
            </p>
          </div>
        )}

        {/* Error Message */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">
            <h3 className="font-bold text-red-700">
              Prediction Unavailable
            </h3>

            <p className="text-red-600 mt-2">
              {error}
            </p>

            <p className="text-sm text-red-600 mt-2">
              Please check your backend server and Internet
              connection, then try refreshing.
            </p>
          </div>
        )}

        {/* Prediction Information */}
        {!loading && !error && data && (
          <>
            <FloodAlert
                key={refreshCount}
                data={data}
            />

            {/* Risk Overview */}
            <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

              <p className="text-sm text-kwift-grey">
                Experimental Seven-Day Risk Estimate
              </p>

              <h3 className="text-xl font-bold mt-2">
                📍 {data.location}, Sarawak
              </h3>

              <div className="mt-5">

                <p
                  className={`text-2xl font-bold ${
                    data.prediction === 1
                      ? "text-amber-600"
                      : "text-green-600"
                  }`}
                >
                  {data.prediction === 1 ? "⚠️" : "✓"}{" "}
                  {data.risk_level}
                </p>

                <p className="text-4xl font-bold text-kwift-black mt-4">
                  {data.risk_score.toFixed(2)}
                  <span className="text-lg text-kwift-grey">
                    {" "} / 100
                  </span>
                </p>

                {/* Risk Score Bar */}
                <div className="w-full bg-gray-200 rounded-full h-3 mt-4 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      data.prediction === 1
                        ? "bg-amber-500"
                        : "bg-green-500"
                    }`}
                    style={{ width: `${data.risk_score}%` }}
                  />
                </div>

                <p className="text-sm text-kwift-grey mt-3">
                  Classification threshold: {data.threshold * 100} / 100
                </p>

              </div>

              <div className="mt-6 border-t border-kwift-border pt-4">

                <p className="text-sm text-kwift-grey">
                  Prediction Period
                </p>

                <p className="font-semibold mt-1">
                  {formatDate(data.prediction_start)} -{" "}
                  {formatDate(data.prediction_end)}
                </p>

                <p className="text-sm text-kwift-grey mt-3">
                  Prediction Model: {data.model}
                </p>

              </div>

            </section>

            {/* Latest Weather Conditions */}
            <section className="mb-6">

              <h3 className="text-xl font-bold text-kwift-black mb-2">
                Latest Weather Conditions
              </h3>

              <p className="text-sm text-kwift-grey mb-4">
                Based on {formatDate(data.reference_date)}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-3xl">🌡️</p>

                  <p className="text-sm text-kwift-grey mt-3">
                    Temperature
                  </p>

                  <p className="text-2xl font-bold mt-2">
                    {data.weather_inputs.Temperature_C.toFixed(2)} °C
                  </p>
                </div>

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-3xl">💧</p>

                  <p className="text-sm text-kwift-grey mt-3">
                    Humidity
                  </p>

                  <p className="text-2xl font-bold mt-2">
                    {data.weather_inputs.Humidity_pct.toFixed(2)}%
                  </p>
                </div>

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-3xl">💨</p>

                  <p className="text-sm text-kwift-grey mt-3">
                    Estimated Wind Speed
                  </p>

                  <p className="text-2xl font-bold mt-2">
                    {data.weather_inputs.Wind_Speed_ms.toFixed(2)} m/s
                  </p>
                </div>

              </div>
            </section>

            {/* Seven-Day Rainfall Forecast */}
            <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

              <h3 className="text-xl font-bold text-kwift-black">
                7-Day Rainfall Forecast
              </h3>

              <p className="text-sm text-kwift-grey mt-2">
                Expected daily rainfall in millimetres (mm).
              </p>

              <div className="overflow-x-auto">
                <div className="grid grid-cols-7 gap-3 mt-8 min-w-[420px]">

                  {data.rainfall_forecast.map((day) => (
                    <div key={day.date} className="text-center">

                      <div className="h-40 flex flex-col justify-end items-center">

                        <p className="text-xs font-semibold mb-2">
                          {day.rainfall_mm.toFixed(1)}
                        </p>

                        <div
                          className="w-8 md:w-12 bg-kwift-yellow rounded-t-md"
                          style={{
                            height: `${
                              (day.rainfall_mm / maxRainfall) * 80
                            }%`
                          }}
                        />

                      </div>

                      <p className="text-xs text-kwift-grey mt-3">
                        {formatDate(day.date).slice(0, 6)}
                      </p>

                    </div>
                  ))}

                </div>
              </div>

              <p className="text-xs text-kwift-grey mt-6">
                Forecast source: {data.weather_source}
              </p>

            </section>

            {/* Recent Rainfall Information */}
            <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

              <h3 className="text-xl font-bold text-kwift-black mb-5">
                Recent Average Daily Rainfall
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                <div>
                  <p className="text-sm text-kwift-grey">
                    Previous 3 Days
                  </p>

                  <p className="text-2xl font-bold mt-2">
                    {data.weather_inputs.Rainfall_3day.toFixed(2)} mm/day
                  </p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">
                    Previous 7 Days
                  </p>

                  <p className="text-2xl font-bold mt-2">
                    {data.weather_inputs.Rainfall_7day.toFixed(2)} mm/day
                  </p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">
                    Previous 14 Days
                  </p>

                  <p className="text-2xl font-bold mt-2">
                    {data.weather_inputs.Rainfall_14day.toFixed(2)} mm/day
                  </p>
                </div>

              </div>

            </section>

            {/* Important Notice */}
            <section className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">

              <h3 className="font-bold text-kwift-black">
                ℹ️ Important Notice
              </h3>

              <p className="text-sm text-kwift-grey mt-3 leading-6">
                {data.disclaimer}
              </p>

              <p className="text-sm text-kwift-grey mt-2">
                The model risk score is not a confirmed probability
                of flooding. Lower Risk does not guarantee safety.
                Always refer to official authorities for flood warnings.
              </p>

            </section>

          </>
        )}

        <FloodPushNotifications />

        <FloodNotificationHistory refreshCount={refreshCount} />  

        <FloodNotificationHistory refreshCount={refreshCount} />

        {/* Footer */}
        <footer className="text-center text-xs text-kwift-grey mt-16 pb-6">
          © 2026 KWIFT | Sarawak, Malaysia
        </footer>

      </main>
    </div>
  );
}

export default FloodPrediction;