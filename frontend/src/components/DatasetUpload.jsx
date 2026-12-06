
import { useState } from "react";

const API_URL =
  "http://localhost:5000/api/flood/upload-dataset";

function DatasetUpload() {

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [validation, setValidation] = useState(null);
  const [error, setError] = useState("");

  // Handle file selection
  function handleFileChange(event) {

    setFile(null);
    setError("");
    setValidation(null);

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
  async function handleUpload() {

    if (!file || uploading) return;

    setUploading(true);
    setError("");
    setValidation(null);

    const formData = new FormData();
    formData.append("file", file);

    try {

      const response = await fetch(API_URL, {
        method: "POST",
        credentials: "include",
        body: formData
      });

      const result = await response.json();

      if (result.validation) {
        setValidation(result.validation);
      }

      if (!response.ok) {
        setError(
          result.error ||
          result.message ||
          "Dataset upload failed."
        );
      }

    } catch (error) {

      setError("Unable to connect to the dataset upload service.");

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
          className="block w-full text-sm"
        />

        <p className="text-xs text-kwift-grey mt-3">
          CSV files only. Maximum request size: 10 MiB.
        </p>

        {file && (
          <div className="bg-gray-100 rounded-lg p-3 mt-4 break-all">

            <p className="font-semibold text-sm">
              {file.name}
            </p>

            <p className="text-xs text-kwift-grey mt-1">
              {(file.size / (1024 * 1024)).toFixed(2)} MiB
            </p>

          </div>
        )}

      </div>

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="mt-5 bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg hover:opacity-80 transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {uploading
          ? "Validating Dataset..."
          : "Upload & Validate Dataset"}
      </button>

      {/* Error Message */}
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 mt-5">
          <p className="font-semibold text-red-700">
            {error}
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
                  Dataset validated successfully.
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
