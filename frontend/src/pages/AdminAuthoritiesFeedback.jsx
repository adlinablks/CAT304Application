
import { useState, useEffect } from "react";
import { getFeedback } from "./authoritiesApi";

const typeLabels = {
  feedback: "General Feedback",
  incorrect: "Incorrect Information",
  request: "Information Request",
  water: "Water Availability",
};

function AdminAuthoritiesFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedType, setSelectedType] = useState("all");

  async function loadFeedback() {
    setLoading(true);
    setError("");

    try {
      const data = await getFeedback();

      if (!Array.isArray(data)) {
        throw new Error("Invalid feedback response.");
      }

      setFeedback(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFeedback();
  }, []);

  const filteredFeedback = feedback.filter(
    (item) =>
      selectedType === "all" ||
      item.type === selectedType
  );

  return (
    <section className="mt-10 mb-10">

      <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
        <div>
          <h3 className="text-xl font-bold">
            Feedback & Information Requests
          </h3>

          <p className="text-sm text-kwift-grey mt-2">
            Review requests submitted by KWIFT users.
          </p>
        </div>

        <button
          onClick={loadFeedback}
          disabled={loading}
          className="bg-kwift-yellow px-4 py-2 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Feedback Summary */}
      <div className="grid sm:grid-cols-2 gap-4 mb-6">

        <div className="bg-white border border-kwift-border rounded-xl p-5">
          <p className="text-sm text-kwift-grey">
            Total Requests
          </p>

          <p className="text-3xl font-bold mt-2">
            {feedback.length}
          </p>
        </div>

        <div className="bg-white border border-kwift-border rounded-xl p-5">
          <p className="text-sm text-kwift-grey">
            Pending Requests
          </p>

          <p className="text-3xl font-bold text-kwift-red mt-2">
            {
              feedback.filter(
                (item) => item.status === "Pending"
              ).length
            }
          </p>
        </div>

      </div>

      {/* Request Filter */}
      <div className="mb-6">
        <label
          htmlFor="feedback-filter"
          className="block text-sm font-semibold mb-2"
        >
          Filter by Request Type
        </label>

        <select
          id="feedback-filter"
          value={selectedType}
          onChange={(e) =>
            setSelectedType(e.target.value)
          }
          className="w-full bg-white border border-kwift-border rounded-lg p-3"
        >
          <option value="all">All Requests</option>

          {Object.entries(typeLabels).map(
            ([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            )
          )}
        </select>
      </div>

      {/* Loading and Error States */}
      {loading ? (
        <div className="bg-white rounded-xl p-6 text-center">
          Loading feedback...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="bg-red-50 text-red-700 rounded-xl p-4"
        >
          {error}
        </div>
      ) : filteredFeedback.length === 0 ? (
        <div className="bg-white border border-kwift-border rounded-xl p-10 text-center">

          <div className="text-4xl mb-4">📩</div>

          <h4 className="font-bold">
            No requests found
          </h4>

          <p className="text-sm text-kwift-grey mt-2">
            Submitted feedback will appear here.
          </p>

        </div>
      ) : (
        <div className="space-y-4">

          {filteredFeedback.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-kwift-border rounded-xl p-6"
            >

              <div className="flex justify-between items-start gap-4">

                <div>
                  <p className="text-xs font-semibold text-kwift-grey uppercase">
                    {typeLabels[item.type] || item.type}
                  </p>

                  <h4 className="text-lg font-bold mt-2">
                    {item.subject}
                  </h4>
                </div>

                <span className="bg-yellow-50 text-sm px-3 py-1 rounded-full">
                  {item.status}
                </span>

              </div>

              <p className="text-sm mt-4 whitespace-pre-wrap break-words">
                {item.message}
              </p>

              <div className="border-t border-kwift-border mt-5 pt-4 text-xs text-kwift-grey space-y-2">

                <p>User ID: {item.user_id}</p>

                <p>
                  Submitted:{" "}
                  {new Date(item.created_at).toLocaleString(
                    "en-MY",
                    { timeZone: "Asia/Kuching" }
                  )}
                </p>

              </div>

            </article>
          ))}

        </div>
      )}

    </section>
  );
}

export default AdminAuthoritiesFeedback;
