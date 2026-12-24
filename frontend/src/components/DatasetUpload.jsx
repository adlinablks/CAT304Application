import API_BASE_URL from "../config/api.js";
import { useState } from "react";

const API_URL =
  `${API_BASE_URL}/api/flood/upload-dataset`;

const SAVE_API_URL =
  `${API_BASE_URL}/api/flood/save-dataset`;

function DatasetUpload() {

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [validation, setValidation] = useState(null);
  const [error, setError] = useState("");
  const [savedCandidate, setSavedCandidate] = useState(null);

  // Handle file selection
  function handleFileChange(event) {

    setFile(null);
    setError("");
    setValidation(null);
    setSavedCandidate(null);

    const selectedFile = event.target.files[0];

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setError("Only CSV files are accepted.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("The selected file exceeds the 10 MiB limit.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  // Upload dataset to Flask
  async function handleUpload(saveCandidate = false) {

  if (!file || uploading) return;

  if (saveCandidate && !validation?.valid) return;

  setUploading(true);
  setError("");
  setValidation(null);
  setSavedCandidate(null);

  const formData = new FormData();
  formData.append("file", file);

  try {

    const response = await fetch(
      saveCandidate ? SAVE_API_URL : API_URL,
      {
        method: "POST",
        credentials: "include",
        body: formData
      }
    );

    const result = await response.json();

    if (result.validation) {
      setValidation(result.validation);
    }

    if (!response.ok) {

      setError(
        result.error ||
        result.message ||
        "Dataset operation failed."
      );

      return;
    }

    if (result.saved && result.metadata) {

      setSavedCandidate(result.metadata);

      setValidation(result.metadata.validation);

    }

  } catch (error) {

    setError("Unable to connect to the dataset service.");

  } finally {

    setUploading(false);

  }
}
  return (
    <section className="bg-white border border-kwift-border rounded-xl p-5 sm:p-6 mb-5">
      <h3 className="text-xl font-bold">Dataset Management</h3>
      <p className="text-sm text-kwift-grey mt-1">Validate and save a candidate. The active model stays unchanged.</p>
      <div className="bg-kwift-cream border border-dashed border-kwift-border rounded-lg p-4 mt-4">
        <label htmlFor="flood-dataset" className="block text-sm font-semibold mb-2">CSV dataset</label>
        <input id="flood-dataset" type="file" accept=".csv" onChange={handleFileChange} disabled={uploading} className="block w-full text-sm text-kwift-grey file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-kwift-black file:text-white file:font-semibold file:cursor-pointer" />
        <p className="text-xs text-kwift-grey mt-2">CSV only · Maximum request size: 10 MiB</p>
      </div>
      <div className="flex flex-wrap gap-3 mt-4">
        <button onClick={() => handleUpload(false)} disabled={!file || uploading} className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50">{uploading ? "Processing..." : "Upload & Validate"}</button>
        <button onClick={() => handleUpload(true)} disabled={!file || uploading || !validation?.valid || !!savedCandidate} className="bg-kwift-black text-white font-semibold px-4 py-2 rounded-lg disabled:opacity-50">{savedCandidate ? "Candidate Saved" : "Save as Candidate"}</button>
      </div>
      {error && <p role="alert" className="bg-red-50 text-red-700 rounded-lg p-3 mt-4 text-sm">{error}</p>}
      {savedCandidate && <div role="status" className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4 text-sm"><p className="font-bold text-green-700">✓ Candidate saved</p><p className="break-all mt-1">{savedCandidate.version_id}</p><p className="text-kwift-grey mt-1">{savedCandidate.status} · {new Date(savedCandidate.uploaded_at).toLocaleString("en-MY", { timeZone: "Asia/Kuching" })}</p><p className="mt-2">Refresh Saved Dataset Versions to view it.</p></div>}
      {validation && <div className="border border-kwift-border rounded-lg p-4 mt-4">
        <h4 className={`font-bold ${validation.valid ? "text-green-700" : "text-red-700"}`}>{validation.valid ? "✓ Validation passed" : "Validation failed"}</h4>
        <p className="text-xs text-kwift-grey mt-1 break-all">{validation.filename}</p>
        {validation.valid ? <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-3">
            {[["Total records", validation.total_records], ["Kuching records", validation.kuching_records], ["Missing values", validation.missing_values], ["Invalid dates", validation.invalid_dates], ["Duplicate dates", validation.duplicate_dates], ["Errors", validation.errors.length]].map(([label, value]) => <div key={label} className="bg-kwift-cream rounded-lg p-3"><p className="text-xs text-kwift-grey">{label}</p><p className="text-lg font-bold mt-1">{value.toLocaleString("en-MY")}</p></div>)}
          </div>
          <p className="text-sm mt-3"><span className="text-kwift-grey">Period:</span> <strong>{validation.start_date} – {validation.end_date}</strong></p>
          {!savedCandidate && <p className="text-xs text-kwift-grey mt-2">Validated, not yet saved.</p>}
        </> : <ul className="list-disc pl-5 mt-3 text-sm text-red-700">{validation.errors.map((message, index) => <li key={index}>{message}</li>)}</ul>}
      </div>}
    </section>
  );
}
export default DatasetUpload;
