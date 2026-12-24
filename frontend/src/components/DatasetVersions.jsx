import API_BASE_URL from "../config/api.js";
import { useState, useEffect } from "react";

const API_BASE = `${API_BASE_URL}/api/flood`;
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
    <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 mb-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div><h3 className="text-xl font-bold">Saved Dataset Versions</h3><p className="text-sm text-kwift-grey mt-1">{loading ? "Loading..." : error ? "Unavailable" : `${datasets.length} saved`}</p></div>
        <button onClick={() => setRefreshCount(previous => previous + 1)} disabled={loading || !!operation || statusLoading} className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50">↻ Refresh</button>
      </div>
      {actionError && <p role="alert" className="bg-red-50 text-red-700 rounded-lg p-3 mt-3 text-sm">{actionError}</p>}
      {message && <p role="status" className="bg-green-50 text-green-700 rounded-lg p-3 mt-3 text-sm">{message}</p>}
      {!loading && error && <p role="alert" className="bg-red-50 text-red-700 rounded-lg p-3 mt-3 text-sm">{error}</p>}
      {!loading && !error && datasets.length === 0 && <p className="bg-kwift-cream rounded-lg p-5 mt-4 text-center text-sm text-kwift-grey">No saved datasets. Upload and validate a CSV to get started.</p>}
      {!loading && !error && datasets.length > 0 && <div className="space-y-3 mt-4">
        {datasets.map(dataset => {
          const versionId = dataset.version_id;
          const isActive = activeVersion === versionId;
          const result = trained[versionId];
          const isTraining = operation?.versionId === versionId && operation.action === "retrain-model";
          const isActivating = operation?.versionId === versionId && operation.action === "activate-model";
          const disabled = !!operation || statusLoading || isActive;
          return <article key={versionId} className="border border-kwift-border rounded-xl p-4 sm:p-5">
            <div className="flex flex-wrap justify-between items-start gap-2">
              <div className="min-w-0"><h4 className="font-bold break-all">{dataset.original_filename}</h4><p className="text-xs text-kwift-grey break-all mt-1">{versionId}</p></div>
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${isActive ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"}`}>{isActive ? "Active" : result ? "Trained" : dataset.status}</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-sm">
              <div><p className="text-kwift-grey text-xs">Kuching records</p><p className="font-semibold mt-1">{dataset.validation.kuching_records.toLocaleString("en-MY")}</p></div>
              <div><p className="text-kwift-grey text-xs">File size</p><p className="font-semibold mt-1">{(dataset.file_size_bytes / (1024 * 1024)).toFixed(2)} MiB</p></div>
              <div><p className="text-kwift-grey text-xs">Historical period</p><p className="font-semibold mt-1">{dataset.validation.start_date} – {dataset.validation.end_date}</p></div>
              <div><p className="text-kwift-grey text-xs">Uploaded</p><p className="font-semibold mt-1">{new Date(dataset.uploaded_at).toLocaleString("en-MY", { timeZone: "Asia/Kuching" })}</p></div>
            </div>
            <p className="text-xs text-green-700 mt-3">✓ Validation passed</p>
            {result && <div className="bg-kwift-cream rounded-lg p-4 mt-3">
              <h5 className="font-bold text-sm">{isActive ? "Activated Model Evaluation" : "Candidate Model Evaluation"}</h5>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-3 text-sm">
                {[["Accuracy", (result.metrics.accuracy * 100).toFixed(2) + "%"], ["Precision", (result.metrics.precision * 100).toFixed(2) + "%"], ["Recall", (result.metrics.recall * 100).toFixed(2) + "%"], ["F1-score", result.metrics.f1_score.toFixed(4)], ["F2-score", result.metrics.f2_score.toFixed(4)]].map(([label,value]) => <div key={label}><p className="text-xs text-kwift-grey">{label}</p><p className="font-bold mt-1 tabular-nums">{value}</p></div>)}
              </div>
              <p className="text-xs text-kwift-grey mt-3">Training: {result.training_records.toLocaleString("en-MY")} · Testing: {result.testing_records.toLocaleString("en-MY")}</p>
              <p className="text-xs text-kwift-grey mt-2">Test periods may differ. Historical metrics do not establish real-world reliability.</p>
            </div>}
            <div className="flex flex-wrap gap-3 mt-4">
              <button type="button" disabled={disabled} onClick={() => runModelAction(versionId, "retrain-model")} className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50">{isTraining ? "Retraining..." : "Retrain Model"}</button>
              <button type="button" disabled={disabled || !result} onClick={() => runModelAction(versionId, "activate-model")} className="bg-kwift-black text-white font-semibold px-4 py-2 rounded-lg disabled:opacity-50">{isActivating ? "Activating..." : isActive ? "Active Model" : "Activate Model"}</button>
            </div>
          </article>;
        })}
      </div>}
    </section>
  );
}
export default DatasetVersions;
