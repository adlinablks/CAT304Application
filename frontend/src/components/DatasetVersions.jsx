import { useState, useEffect } from "react";

const API_BASE = "http://localhost:5000/api/flood";
const API_URL = `${API_BASE}/datasets`;

function DatasetVersions({ activeVersion, onActivated, statusLoading }) {

  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);
  const [trained, setTrained] = useState({});
  const [operation, setOperation] = useState(null);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  async function runModelAction(versionId, action) {
    if (operation || statusLoading) return;

    if (action === "activate-model" && !window.confirm(
      "Activate this experimental model? Future predictions will use it. " +
      "Review the evaluation results first."
    )) return;

    setOperation({ versionId, action });
    setActionError("");
    setMessage("");

    if (action === "retrain-model") {
      setTrained(previous => ({ ...previous, [versionId]: null }));
    }

    try {
      const response = await fetch(`${API_BASE}/${action}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version_id: versionId,
          ...(action === "activate-model" ? { confirm: true } : {})
        })
      });

      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "Model operation failed.");
      }

      if (action === "retrain-model") {
        setTrained(previous => ({ ...previous, [versionId]: result }));
        setMessage("Retraining completed. Review the metrics before activation.");
      } else {
        setMessage("Model activated successfully. Refreshing model status.");
        onActivated();
      }
    } catch (error) {
      setActionError(error.message);
    } finally {
      setOperation(null);
    }
  }

  // Retrieve saved dataset versions
  useEffect(() => {

    const controller = new AbortController();

    async function fetchDatasets() {

      setLoading(true);
      setError("");

      try {

        const response = await fetch(API_URL, {
          credentials: "include",
          signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to retrieve datasets."
          );
        }

        setDatasets(result.datasets);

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

    fetchDatasets();

    return () => controller.abort();

  }, [refreshCount]);

  return (
    <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

      {/* Section Heading */}
      <div className="flex flex-wrap justify-between items-center gap-4">

        <h3 className="text-xl font-bold text-kwift-black">
          Saved Dataset Versions
        </h3>

        <button
          onClick={() => setRefreshCount(previous => previous + 1)}
          disabled={loading || !!operation || statusLoading}
          className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
        >
          Refresh
        </button>

      </div>

      <p className="text-sm text-kwift-grey mt-3">
        View, retrain and activate saved candidate datasets.
        Refresh the list after saving a new dataset.
      </p>

      {actionError && (
        <div role="alert" className="bg-red-50 text-red-700 rounded-lg p-4 mt-5">
          {actionError}
        </div>
      )}

      {message && (
        <div role="status" className="bg-green-50 text-green-700 rounded-lg p-4 mt-5">
          {message}
        </div>
      )}

      {/* Loading Message */}
      {loading && (
        <p className="text-kwift-grey mt-5">
          Retrieving saved datasets...
        </p>
      )}

      {/* Error Message */}
      {!loading && error && (
        <div role="alert" className="bg-red-50 text-red-700 rounded-lg p-4 mt-5">
          {error}
        </div>
      )}

      {/* Empty Dataset List */}
      {!loading && !error && datasets.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-6 mt-5 text-center">

          <p className="font-semibold">
            No saved datasets
          </p>

          <p className="text-sm text-kwift-grey mt-2">
            Upload, validate and save a candidate dataset
            to display it here.
          </p>

        </div>
      )}

      {/* Saved Dataset List */}
      {!loading && !error && datasets.length > 0 && (

        <div className="space-y-4 mt-6">

          <p className="text-sm text-kwift-grey">
            Total saved datasets: {datasets.length}
          </p>

          {datasets.map(dataset => {
            const versionId = dataset.version_id;
            const isActive = activeVersion === versionId;
            const result = trained[versionId];
            const isTraining = operation?.versionId === versionId &&
              operation.action === "retrain-model";
            const isActivating = operation?.versionId === versionId &&
              operation.action === "activate-model";
            const disabled = !!operation || statusLoading || isActive;

            return (

            <div
              key={dataset.version_id}
              className="border border-kwift-border rounded-xl p-5"
            >

              <div className="flex flex-wrap justify-between items-center gap-3">

                <h4 className="font-bold break-all">
                  {dataset.original_filename}
                </h4>

                <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-3 py-1 rounded-full">
                  {isActive ? "Active" : result ? "Trained" : dataset.status}
                </span>

              </div>

              <p className="text-xs text-kwift-grey break-all mt-3">
                {dataset.version_id}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

                <div>
                  <p className="text-sm text-kwift-grey">
                    Kuching Records
                  </p>

                  <p className="font-semibold">
                    {dataset.validation.kuching_records
                      .toLocaleString("en-MY")}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">
                    File Size
                  </p>

                  <p className="font-semibold">
                    {(dataset.file_size_bytes /
                      (1024 * 1024)).toFixed(2)} MiB
                  </p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">
                    Historical Period
                  </p>

                  <p className="font-semibold text-sm">
                    {dataset.validation.start_date} to{" "}
                    {dataset.validation.end_date}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-kwift-grey">
                    Uploaded
                  </p>

                  <p className="font-semibold text-sm">
                    {new Date(dataset.uploaded_at)
                      .toLocaleString("en-MY")}
                  </p>
                </div>

              </div>

              <p className="text-sm text-green-700 mt-5">
                Dataset validation passed
              </p>

              <p className="text-xs text-kwift-grey mt-2">
                {isActive
                  ? "Used by the currently active model."
                  : "Candidate dataset. Not active for predictions."}
              </p>

              {result && (
                <div className="bg-gray-50 rounded-lg p-4 mt-5">
                  <h5 className="font-bold">Candidate Model Evaluation</h5>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 text-sm">
                    <p>Accuracy: <strong>{(result.metrics.accuracy * 100).toFixed(2)}%</strong></p>
                    <p>Precision: <strong>{(result.metrics.precision * 100).toFixed(2)}%</strong></p>
                    <p>Recall: <strong>{(result.metrics.recall * 100).toFixed(2)}%</strong></p>
                    <p>F1-score: <strong>{result.metrics.f1_score.toFixed(4)}</strong></p>
                    <p>F2-score: <strong>{result.metrics.f2_score.toFixed(4)}</strong></p>
                  </div>
                  <p className="text-xs text-kwift-grey mt-3">
                    Training records: {result.training_records.toLocaleString("en-MY")} | Testing records: {result.testing_records.toLocaleString("en-MY")}
                  </p>
                  <p className="text-xs text-kwift-grey mt-2">
                    Historical metrics may use different test periods and do not establish real-world flood forecasting reliability.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-3 mt-5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => runModelAction(versionId, "retrain-model")}
                  className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
                >
                  {isTraining ? "Retraining..." : "Retrain Model"}
                </button>
                <button
                  type="button"
                  disabled={disabled || !result}
                  onClick={() => runModelAction(versionId, "activate-model")}
                  className="bg-kwift-black text-white font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
                >
                  {isActivating ? "Activating..." : isActive ? "Active Model" : "Activate Model"}
                </button>
              </div>
            </div>
            );
          })}

        </div>

      )}

    </section>
  );
}

export default DatasetVersions;
