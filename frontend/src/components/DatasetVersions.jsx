
import { useState, useEffect } from "react";

const API_URL =
  "http://localhost:5000/api/flood/datasets";

function DatasetVersions() {

  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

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
          disabled={loading}
          className="bg-kwift-yellow text-kwift-black font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
        >
          Refresh
        </button>

      </div>

      <p className="text-sm text-kwift-grey mt-3">
        View previously saved candidate datasets.
        Refresh the list after saving a new dataset.
      </p>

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

          {datasets.map(dataset => (

            <div
              key={dataset.version_id}
              className="border border-kwift-border rounded-xl p-5"
            >

              <div className="flex flex-wrap justify-between items-center gap-3">

                <h4 className="font-bold break-all">
                  {dataset.original_filename}
                </h4>

                <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-3 py-1 rounded-full">
                  {dataset.status}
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
                ✓ Dataset validation passed
              </p>

              <p className="text-xs text-kwift-grey mt-2">
                Saved as a candidate dataset.
                Not activated for model predictions.
              </p>

            </div>

          ))}

        </div>

      )}

    </section>
  );
}

export default DatasetVersions;
