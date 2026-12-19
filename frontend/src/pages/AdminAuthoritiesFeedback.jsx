
import { useState, useEffect } from "react";
import { getFeedback, updateFeedbackStatus } from "./authoritiesApi";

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
  const [draftStatuses, setDraftStatuses] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [statusNotice, setStatusNotice] = useState(null);

  async function loadFeedback() {
    setLoading(true);
    setError("");

    try {
      const data = await getFeedback();

      if (!Array.isArray(data)) {
        throw new Error("Invalid feedback response.");
      }

      setFeedback(data);
      setDraftStatuses({});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  loadFeedback();
}, []);

// Update feedback status
async function handleStatusUpdate(id, status) {
  setUpdatingId(id);
  setStatusNotice(null);

  try {
    const updated = await updateFeedbackStatus(id, status);

    setFeedback((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, status: updated.status }
          : item
      )
    );

    setStatusNotice({
      success: true,
      message: "Feedback status updated successfully."
    });
  } catch (err) {
    setStatusNotice({
      success: false,
      message: err.message
    });
  } finally {
    setUpdatingId(null);
  }
}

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
          disabled={loading || updatingId !== null}
          className="bg-kwift-yellow px-4 py-2 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {statusNotice && (
      <div
        role="status"
        className={`rounded-lg p-4 mb-5 ${
          statusNotice.success
            ? "bg-green-50 text-green-700"
            : "bg-red-50 text-red-700"
        }`}
      >
        {statusNotice.message}
      </div>
    )}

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

                <span
                className={`text-sm font-semibold px-3 py-1 rounded-full ${
                  item.status === "Reviewed"
                    ? "bg-green-100 text-green-700"
                    : item.status === "In Progress"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-yellow-100 text-yellow-700"
                }`}
              >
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
            <div className="border-t border-kwift-border mt-5 pt-4">
              <label
                htmlFor={`status-${item.id}`}
                className="block text-sm font-semibold mb-2"
              >
                Update Feedback Status
              </label>

              <div className="flex flex-wrap gap-3">
                <select
                  id={`status-${item.id}`}
                  value={draftStatuses[item.id] ?? item.status}
                  disabled={updatingId !== null}
                  onChange={(e) =>
                    setDraftStatuses((previous) => ({
                      ...previous,
                      [item.id]: e.target.value
                    }))
                  }
                  className="border border-kwift-border bg-white rounded-lg px-4 py-2"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Reviewed">Reviewed</option>
                </select>

                <button
                  type="button"
                  disabled={
                    updatingId !== null ||
                    (draftStatuses[item.id] ?? item.status) === item.status
                  }
                  onClick={() =>
                    handleStatusUpdate(
                      item.id,
                      draftStatuses[item.id] ?? item.status
                    )
                  }
                  className="bg-kwift-yellow text-kwift-black px-5 py-2 rounded-lg font-semibold hover:brightness-95 disabled:opacity-50"
                >
                  {updatingId === item.id ? "Updating..." : "Update Status"}
                </button>
              </div>
            </div>
            </article>
          ))}

        </div>
      )}

    </section>
  );
}

export default AdminAuthoritiesFeedback;
