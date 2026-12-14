import DatasetVersions from "../components/DatasetVersions";
import DatasetUpload from "../components/DatasetUpload";
import { useState, useEffect } from "react";

const API_URL = "http://localhost:5000/api/flood/model-status";

// Reusable information card
function StatCard({ label, value }) {
  return (
    <div className="bg-white border border-kwift-border rounded-xl p-6">
      <p className="text-sm text-kwift-grey">{label}</p>
      <p className="text-2xl font-bold text-kwift-black mt-2">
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

        {/* Loading Message */}
        {loading && !data && (
          <div className="bg-white border border-kwift-border rounded-xl p-10 text-center">
            <p className="text-kwift-grey">
              Retrieving machine learning model information...
            </p>
          </div>
        )}

        {/* Error Message */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6">

            <h3 className="font-bold text-red-700">
              Model Status Unavailable
            </h3>

            <p className="text-red-600 mt-2">
              {error}
            </p>

          </div>
        )}

        {!loading && !error && data?.status !== "Available" && (
          <div role="alert" className="bg-red-50 text-red-700 rounded-xl p-6">
            {data?.message || "Model status unavailable."}
          </div>
        )}

        {!error && data?.status === "Available" && (
          <>

            {/* Model Overview */}
            <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

              <div className="flex justify-between items-center gap-4">

                <h3 className="text-xl font-bold text-kwift-black">
                  Machine Learning Model
                </h3>

                <span className="bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm font-semibold">
                  {data.status}
                </span>

              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">

                <div>
                  <p className="text-sm text-kwift-grey">Algorithm</p>
                  <p className="font-bold mt-1">{data.model_name}</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Location</p>
                  <p className="font-bold mt-1">{data.location}, Sarawak</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Prediction Horizon</p>
                  <p className="font-bold mt-1">{data.prediction_days} days</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Decision Threshold</p>
                  <p className="font-bold mt-1">{data.threshold * 100} / 100</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Model Type</p>
                  <p className="font-bold mt-1">
                    {data.experimental ? "Experimental" : "Standard"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Target Definition</p>
                  <p className="font-bold mt-1">{data.target_definition}</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Active Dataset Version</p>
                  <p className="font-bold mt-1 break-all">{data.dataset_version}</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">Trained At</p>
                  <p className="font-bold mt-1">
                    {data.trained_at ? new Date(data.trained_at).toLocaleString("en-MY") : "Not recorded"}
                  </p>
                </div>

              </div>

            </section>

            {/* Model Performance */}
            <section className="mb-6">

              <h3 className="text-xl font-bold text-kwift-black mb-2">
                Model Performance
              </h3>

              <p className="text-sm text-kwift-grey mb-5">
                Preliminary evaluation results from historical testing.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">

                <StatCard
                  label="Accuracy"
                  value={percentage(data.metrics.accuracy)}
                />

                <StatCard
                  label="Precision"
                  value={percentage(data.metrics.precision)}
                />

                <StatCard
                  label="Recall"
                  value={percentage(data.metrics.recall)}
                />

                <StatCard
                  label="F1-score"
                  value={data.metrics.f1_score.toFixed(4)}
                />

                <StatCard
                  label="F2-score"
                  value={data.metrics.f2_score.toFixed(4)}
                />

                <StatCard
                  label="Input Features"
                  value={data.feature_count}
                />

              </div>

            </section>

            {/* Historical Dataset Information */}
            <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

              <h3 className="text-xl font-bold text-kwift-black">
                Historical Dataset Information
              </h3>

              <p className="text-sm text-kwift-grey mt-2">
                Statistics source: {data.dataset_statistics_source}.
              </p>

              {data.dataset ? (
              <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">

                <StatCard
                  label="Original Records"
                  value={formatNumber(data.dataset.original_records)}
                />

                <StatCard
                  label="Kuching Records"
                  value={formatNumber(data.dataset.kuching_records)}
                />

                <StatCard
                  label="Training-ready Records"
                  value={formatNumber(data.dataset.training_ready_records)}
                />

              </div>

              <div className="mt-6">

                <p className="text-sm text-kwift-grey">
                  Historical Data Period
                </p>

                <p className="font-bold mt-2">
                  {data.dataset.start_date} to {data.dataset.end_date}
                </p>

              </div>

              {/* Target Distribution */}
              <div className="border-t border-kwift-border mt-6 pt-6">

                <h4 className="font-bold text-kwift-black">
                  Target Distribution
                </h4>

                <div className="flex h-4 rounded-full overflow-hidden bg-gray-200 mt-4">

                  <div
                    className="bg-green-500"
                    style={{ width: `${100 - positivePercentage}%` }}
                  />

                  <div
                    className="bg-amber-500"
                    style={{ width: `${positivePercentage}%` }}
                  />

                </div>

                <div className="flex flex-wrap justify-between gap-3 mt-4">

                  <p className="text-sm text-green-700">
                    Negative records:{" "}
                    {formatNumber(data.dataset.negative_records)}
                  </p>

                  <p className="text-sm text-amber-700">
                    Positive records:{" "}
                    {formatNumber(data.dataset.positive_records)}
                  </p>

                </div>

                <p className="text-sm text-kwift-grey mt-3">
                  Positive target proportion:{" "}
                  {positivePercentage.toFixed(2)}%
                </p>

              </div>

              </>
              ) : (
                <p className="text-sm text-kwift-grey mt-4">Dataset statistics unavailable.</p>
              )}
            </section>

            {/* Technical Information */}
            <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

              <h3 className="text-xl font-bold text-kwift-black">
                Technical Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">

                <div>
                  <p className="text-sm text-kwift-grey">
                    Saved Scikit-learn Version
                  </p>
                  <p className="font-bold mt-1">{data.sklearn_version}</p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">
                    Installed Scikit-learn Version
                  </p>
                  <p className="font-bold mt-1">
                    {data.current_sklearn_version}
                  </p>
                </div>

              </div>

              <p className={`mt-4 font-medium ${
                data.sklearn_version === data.current_sklearn_version
                  ? "text-green-700"
                  : "text-red-700"
              }`}>

                {data.sklearn_version === data.current_sklearn_version
                  ? "Scikit-learn versions match"
                  : "Scikit-learn version mismatch"}

              </p>

              <h4 className="font-bold mt-6 mb-3">
                Model Input Features
              </h4>

              <div className="flex flex-wrap gap-2">

                {data.features.map(feature => (
                  <span
                    key={feature}
                    className="bg-gray-100 text-sm px-3 py-2 rounded-lg"
                  >
                    {feature}
                  </span>
                ))}

              </div>

            </section>

            {/* Dataset Management */}
            <DatasetUpload />

            {/* Saved Dataset Versions */}
            <DatasetVersions
              activeVersion={data.dataset_version}
              statusLoading={loading}
              onActivated={() => {
                setLoading(true);
                setRefreshCount(previous => previous + 1);
              }}
            />

            {/* Important Notice */}
            <section className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">

              <h3 className="font-bold text-kwift-black">
                Important Notice
              </h3>

              <p className="text-sm text-kwift-grey mt-3 leading-6">
                This is an experimental rainfall-based prediction model.
                Its historical evaluation metrics do not establish
                real-world flood forecasting reliability.
                Further validation against verified flood incidents
                is required before operational deployment.
              </p>

            </section>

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
