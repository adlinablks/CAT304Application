import DatasetVersions from "../components/DatasetVersions";
import DatasetUpload from "../components/DatasetUpload";
import { useState, useEffect } from "react";

const API_URL = "http://localhost:5000/api/flood/model-status";

// Reusable information card
function StatCard({ label, value }) {
  return (
    <div className="bg-kwift-cream rounded-lg p-4">
      <p className="text-sm text-kwift-grey">{label}</p>
      <p className="text-2xl font-bold text-kwift-black mt-1 tabular-nums">
        {value}
      </p>
    </div>
  );
}

function AdminFloodPrediction({ onBack }) {

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  // Retrieve model status from Flask
  useEffect(() => {

    const controller = new AbortController();

    async function fetchModelStatus() {

      setLoading(true);
      setError("");


      try {

        const response = await fetch(API_URL, {
          credentials: "include",
          signal: controller.signal
        });

        const result = await response.json();

        if (response.status === 401) {
          throw new Error("Please log in to your administrator account.");
        }

        if (response.status === 403) {
          throw new Error("Administrator access required.");
        }

        if (!response.ok) {
          throw new Error(
            result.error ||
            result.message ||
            "Unable to retrieve model status."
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

    fetchModelStatus();

    return () => controller.abort();

  }, [refreshCount]);

  // Format percentage values
  function percentage(value) {
    return (value * 100).toFixed(2) + "%";
  }

  // Format large numbers
  function formatNumber(value) {
    return value.toLocaleString("en-MY");
  }

  // Calculate positive target percentage
  const positivePercentage =
    data?.dataset && data.dataset.training_ready_records > 0
      ? (data.dataset.positive_records /
         data.dataset.training_ready_records) * 100
      : 0;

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

          {onBack && (
            <button
              onClick={onBack}
              className="bg-kwift-black text-white px-5 py-2 rounded-lg hover:opacity-80 transition"
            >
              Back to Admin Dashboard
            </button>
          )}

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">

        {/* Page Heading */}
        <section className="mb-8">

          <p className="text-sm font-semibold text-kwift-red uppercase tracking-widest">
            Administrator Panel
          </p>

          <h2 className="text-3xl md:text-4xl font-bold text-kwift-black mt-3">
            Flood Prediction Management
          </h2>

          <p className="text-kwift-grey mt-3">
            Monitor machine learning model performance,
            technical information and historical datasets.
          </p>

          <button
            onClick={() => setRefreshCount(previous => previous + 1)}
            disabled={loading}
            className="mt-5 bg-kwift-yellow text-kwift-black font-semibold px-5 py-2 rounded-lg hover:opacity-80 transition disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Model Status"}
          </button>
        </section>
        {loading && !data && <p role="status" className="bg-white border border-kwift-border rounded-xl p-6 text-center text-kwift-grey">Loading model status...</p>}
        {!loading && error && <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 mb-6"><strong>Model status unavailable</strong><p className="text-sm mt-1">{error}</p></div>}
        {!loading && !error && data?.status !== "Available" && <div role="alert" className="bg-red-50 text-red-700 rounded-xl p-4">{data?.message || "Model status unavailable."}</div>}
        {!error && data?.status === "Available" && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
              <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 min-w-0">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h3 className="text-xl font-bold">Machine Learning Model</h3>
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">{data.status}</span>
                </div>
                <p className="text-2xl font-bold mt-4">{data.model_name}</p>
                <p className="text-sm text-kwift-grey mt-1">📍 {data.location}, Sarawak · {data.experimental ? "Experimental" : "Standard"}</p>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <StatCard label="Prediction horizon" value={`${data.prediction_days} days`} />
                  <StatCard label="Decision threshold" value={`${data.threshold * 100}/100`} />
                </div>
                <dl className="mt-4 pt-4 border-t border-kwift-border space-y-3 text-sm">
                  <div><dt className="text-kwift-grey">Active dataset</dt><dd className="font-semibold break-all mt-1">{data.dataset_version}</dd></div>
                  <div><dt className="text-kwift-grey">Trained at</dt><dd className="font-semibold mt-1">{data.trained_at ? new Date(data.trained_at).toLocaleString("en-MY", { timeZone: "Asia/Kuching" }) : "Not recorded"}</dd></div>
                  <div><dt className="text-kwift-grey">Target</dt><dd className="font-semibold mt-1">{data.target_definition}</dd></div>
                </dl>
              </section>
              <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 min-w-0">
                <h3 className="text-xl font-bold">Model Performance</h3>
                <p className="text-sm text-kwift-grey mt-1">Historical test results</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                  <StatCard label="Accuracy" value={percentage(data.metrics.accuracy)} />
                  <StatCard label="Precision" value={percentage(data.metrics.precision)} />
                  <StatCard label="Recall" value={percentage(data.metrics.recall)} />
                  <StatCard label="F1-score" value={data.metrics.f1_score.toFixed(4)} />
                  <StatCard label="F2-score" value={data.metrics.f2_score.toFixed(4)} />
                  <StatCard label="Input features" value={data.feature_count} />
                </div>
                <p className="text-xs text-kwift-grey mt-4">Historical metrics do not establish real-world flood forecasting reliability.</p>
              </section>
            </div>
            <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 mb-5">
              <div className="flex flex-wrap justify-between items-baseline gap-2">
                <h3 className="text-xl font-bold">Historical Dataset</h3>
                <p className="text-xs text-kwift-grey">Source: {data.dataset_statistics_source}</p>
              </div>
              {data.dataset ? <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  <StatCard label="Original records" value={formatNumber(data.dataset.original_records)} />
                  <StatCard label="Kuching records" value={formatNumber(data.dataset.kuching_records)} />
                  <StatCard label="Training-ready records" value={formatNumber(data.dataset.training_ready_records)} />
                </div>
                <p className="text-sm mt-4"><span className="text-kwift-grey">Historical period:</span> <strong>{data.dataset.start_date} – {data.dataset.end_date}</strong></p>
                <div className="mt-4 pt-4 border-t border-kwift-border">
                  <div className="flex flex-wrap justify-between items-center gap-2 text-sm"><h4 className="font-bold">Target Distribution</h4><span className="text-kwift-grey">{positivePercentage.toFixed(2)}% positive</span></div>
                  <div className="flex h-3 rounded-full overflow-hidden bg-gray-200 mt-3" role="img" aria-label={`${positivePercentage.toFixed(2)} percent positive targets`}>
                    <div className="bg-gray-400" style={{ width: `${100 - positivePercentage}%` }} />
                    <div className="bg-amber-500" style={{ width: `${positivePercentage}%` }} />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 mt-2 text-sm"><span className="text-kwift-grey">● Negative: {formatNumber(data.dataset.negative_records)}</span><span className="text-amber-700">● Positive: {formatNumber(data.dataset.positive_records)}</span></div>
                </div>
              </> : <p className="text-sm text-kwift-grey mt-4">Dataset statistics unavailable.</p>}
            </section>
            <DatasetUpload />
            <DatasetVersions activeVersion={data.dataset_version} statusLoading={loading} onActivated={() => {
              setLoading(true);
              setRefreshCount(previous => previous + 1);
            }} />
            <details className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 mb-5" open={data.sklearn_version !== data.current_sklearn_version || undefined}>
              <summary className="cursor-pointer font-bold text-lg">Technical Information <span className={`ml-2 text-xs font-semibold ${data.sklearn_version === data.current_sklearn_version ? "text-green-700" : "text-red-700"}`}>{data.sklearn_version === data.current_sklearn_version ? "Versions match" : "Version mismatch"}</span></summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
                <div><p className="text-kwift-grey">Saved Scikit-learn version</p><p className="font-semibold">{data.sklearn_version}</p></div>
                <div><p className="text-kwift-grey">Installed Scikit-learn version</p><p className="font-semibold">{data.current_sklearn_version}</p></div>
              </div>
              <h4 className="font-bold text-sm mt-4 mb-2">Model input features</h4>
              <div className="flex flex-wrap gap-2">{data.features.map(feature => <span key={feature} className="bg-kwift-cream text-xs px-3 py-2 rounded-lg break-all">{feature}</span>)}</div>
            </details>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900"><strong>Experimental model.</strong> Further validation against verified flood incidents is required before operational use.</div>
          </>
        )}

        {/* Footer */}
        <footer className="text-center text-xs text-kwift-grey mt-16 pb-6">
          © 2026 KWIFT | Sarawak, Malaysia
        </footer>

      </main>
    </div>
  );
}
export default AdminFloodPrediction;
