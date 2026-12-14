
import { useState } from "react";

const API_URL =
  "http://localhost:5000/api/flood/upload-dataset";

const SAVE_API_URL =
  "http://localhost:5000/api/flood/save-dataset";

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
    <section className="bg-white border border-kwift-border rounded-xl p-7 mb-6">

      <h3 className="text-xl font-bold text-kwift-black">
        Dataset Management
      </h3>

      <p className="text-sm text-kwift-grey mt-3">
        Upload and validate an updated historical flood dataset.
        The active dataset will not be replaced.
      </p>

      {/* File Selection */}
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 mt-5">

        <label className="block font-semibold mb-3">
          Select CSV Dataset
        </label>

        <input
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          disabled={uploading}
          aria-label="Select CSV dataset"
          className="block w-full text-sm text-kwift-grey
          file:mr-4 file:py-2.5 file:px-5
          file:rounded-lg file:border-0
          file:bg-kwift-black file:text-white
          file:font-semibold file:cursor-pointer
          hover:file:opacity-80"
        />

        <p className="text-xs text-kwift-grey mt-3">
          CSV files only. Maximum request size: 10 MiB.
        </p>

      </div>

         {/* Upload and Save Buttons */}
        <div className="flex flex-wrap gap-3 mt-5">

        <button
            onClick={() => handleUpload(false)}
            disabled={!file || uploading}
            className="bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg hover:opacity-80 transition disabled:opacity-50 disabled:cursor-not-allowed"
         >
        {uploading ? "Processing..." : "Upload & Validate Dataset"}
        </button>

        <button
            onClick={() => handleUpload(true)}
            disabled={!file || uploading || !validation?.valid || !!savedCandidate}
            className="bg-kwift-black text-white font-semibold px-5 py-3 rounded-lg hover:opacity-80 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
        {savedCandidate ? "Candidate Saved" : "Save as Candidate"}
     </button>

</div>

      {/* Error Message */}
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 mt-5">
          <p className="font-semibold text-red-700">
            {error}
          </p>
        </div>
      )}

      {/* Saved Candidate Information */}
      {savedCandidate && (
        
        <div className="bg-green-50 border border-green-200 rounded-xl p-5 mt-6">

        <h4 className="font-bold text-green-700">
        ✓ Candidate Dataset Saved Successfully
        </h4>

        <p className="text-sm mt-4">
        Version ID:
         </p>

        <p className="font-semibold text-sm break-all mt-1">
        {savedCandidate.version_id}
        </p>

        <p className="text-sm mt-4">
        Status: {savedCandidate.status}
        </p>

        <p className="text-sm mt-2">
        Uploaded:{" "}
        {new Date(savedCandidate.uploaded_at)
        .toLocaleString("en-MY")}
        </p>

        <p className="text-sm text-green-700 mt-4">
        The candidate dataset has been saved.
        The active dataset and trained model remain unchanged.
        </p>

        </div>

        )}

      {/* Validation Results */}
      {validation && (
        <div className="border border-kwift-border rounded-xl p-5 mt-6">

          <h4 className={`font-bold text-lg ${
            validation.valid
              ? "text-green-700"
              : "text-red-700"
          }`}>
            {validation.valid
              ? "✓ Dataset Validation Successful"
              : "Dataset Validation Failed"}
          </h4>

          <p className="text-sm text-kwift-grey mt-2 break-all">
            {validation.filename}
          </p>

          {/* Dataset Statistics */}
          {validation.valid && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-5">

                {[
                  ["Total Records", validation.total_records],
                  ["Kuching Records", validation.kuching_records],
                  ["Missing Values", validation.missing_values],
                  ["Invalid Dates", validation.invalid_dates],
                  ["Duplicate Dates", validation.duplicate_dates],
                  ["Validation Errors", validation.errors.length]
                ].map(([label, value]) => (

                  <div
                    key={label}
                    className="bg-gray-50 rounded-lg p-4"
                  >
                    <p className="text-xs text-kwift-grey">
                      {label}
                    </p>

                    <p className="text-xl font-bold mt-2">
                      {value.toLocaleString("en-MY")}
                    </p>
                  </div>

                ))}

              </div>

              <div className="mt-5">

                <p className="text-sm text-kwift-grey">
                  Historical Data Period
                </p>

                <p className="font-semibold mt-1">
                  {validation.start_date} to {validation.end_date}
                </p>

              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-5">
                <p className="text-sm">
                 {savedCandidate
                    ? "Candidate dataset saved successfully."
                     : "Dataset validated successfully but not saved."}
                    {" "}
                The active dataset and trained model
                have not been replaced.
                </p>
              </div>
            </>
          )}

          {/* Validation Errors */}
          {!validation.valid && (
            <ul className="list-disc pl-5 mt-4 text-sm text-red-700">

              {validation.errors.map((message, index) => (
                <li key={index} className="mt-2">
                  {message}
                </li>
              ))}

            </ul>
          )}

        </div>
      )}

    </section>
  );
}

export default DatasetUpload;
