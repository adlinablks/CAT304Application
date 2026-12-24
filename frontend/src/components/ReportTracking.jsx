import API_BASE_URL from "../config/api.js";
import { useEffect, useState } from "react";

const API_URL = `${API_BASE_URL}/api/infrastructure`;

const WORKFLOW_STAGES = [
  "Pending Review",
  "Verified",
  "Assigned",
  "In Progress",
  "Resolved",
];

const STATUS_COLORS = {
  "Pending Review": "bg-amber-100 text-amber-800",
  Verified: "bg-purple-100 text-purple-800",
  Assigned: "bg-blue-100 text-blue-800",
  "In Progress": "bg-orange-100 text-orange-800",
  Resolved: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

function ReportTracking({ reportId, reportStatus }) {
  const [tracking, setTracking] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!expanded) return;

    const controller = new AbortController();

    async function loadTracking() {
      setLoading(true);
      setError("");
      setTracking(null);

      try {
        const response = await fetch(
          `${API_URL}/reports/${reportId}/tracking`,
          {
            credentials: "include",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load report tracking."
          );
        }

        setTracking(data.tracking);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTracking();

    return () => controller.abort();
  }, [expanded, reportId]);

  function formatDate(date) {
    return date
      ? new Date(date).toLocaleString("en-MY")
      : "-";
  }

  const currentStage = tracking
    ? WORKFLOW_STAGES.indexOf(tracking.status)
    : -1;

  const isRejected = tracking?.status === "Rejected";

const isResolved = tracking?.status === "Resolved";

const isClosedReport =
  (tracking?.status || reportStatus) === "Resolved" ||
  (tracking?.status || reportStatus) === "Rejected";

  return (
    <div className="mt-5 border-t border-kwift-border pt-4">

      <button
  type="button"
  onClick={() => setExpanded(!expanded)}
  aria-expanded={expanded}
  className="w-full bg-kwift-black text-white rounded-lg py-3 font-semibold hover:opacity-90"
>
  {expanded
    ? isClosedReport
      ? "Hide Report History ↑"
      : "Hide Report Progress ↑"
    : isClosedReport
      ? "View Report History →"
      : "Track Report Progress →"}
</button>

      {expanded && (
        <div className="mt-4">

          {loading && (
            <p className="text-sm text-kwift-grey py-4">
              Loading report progress...
            </p>
          )}

          {error && (
            <div className="bg-red-50 text-red-700 rounded-lg p-4">
              {error}
            </div>
          )}

          {!loading && tracking && (
            <div className="space-y-5">

              {/* Current Status */}
              <div className="bg-kwift-cream rounded-xl p-4">

                <p className="text-xs font-semibold text-kwift-grey mb-2">
                  CURRENT STATUS
                </p>

                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                    STATUS_COLORS[tracking.status] ||
                    "bg-gray-100"
                  }`}
                >
                  {tracking.status}
                </span>

                <div className="text-sm mt-4 space-y-2">

                  <p>
                    <strong>Priority: </strong>
                    {tracking.priority || "Awaiting classification"}
                  </p>

                  <p>
                    <strong>Assigned Authority: </strong>
                    {tracking.authority_name || "Not assigned yet"}
                  </p>

                  <p>
                    <strong>Authority Acknowledgement: </strong>
                    {tracking.acknowledged_at
                      ? formatDate(tracking.acknowledged_at)
                      : "Not acknowledged yet"}
                  </p>

                  {tracking.resolved_at && (
                    <p>
                      <strong>Resolved On: </strong>
                      {formatDate(tracking.resolved_at)}
                    </p>
                  )}

                </div>
              </div>

              {/* Progress Stages */}
              {!isRejected && (
                <div>
                  <h4 className="font-bold mb-4">
                    Report Progress
                  </h4>

                  <div className="space-y-3">

                    {WORKFLOW_STAGES.map((stage, index) => {

                      const completed =
  isResolved || index < currentStage;

const current =
  !isResolved && index === currentStage;

const finalCompleted =
  isResolved && stage === "Resolved";

                      return (
                        <div
                          key={stage}
                          className="flex items-center gap-3"
                        >

                          <div
                            className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-bold text-sm ${
                              completed
                                ? "bg-green-600 text-white"
                                : current
                                ? "bg-kwift-yellow text-black"
                                : "bg-gray-200 text-gray-500"
                            }`}
                          >
                            {completed ? "✓" : index + 1}
                          </div>

                          <span
  className={`text-sm ${
    finalCompleted
      ? "font-bold text-green-700"
      : current
      ? "font-bold text-kwift-black"
      : completed
      ? "text-green-700"
      : "text-kwift-grey"
  }`}
>
  {stage}

  {current && " — Current"}

  {finalCompleted && " — Completed"}
</span>

                        </div>
                      );
                    })}

                  </div>
                </div>
              )}

{/* Successful Resolution */}
{isResolved && (
  <div className="bg-green-50 border border-green-200 rounded-xl p-4">

    <h4 className="font-bold text-green-800">
      ✓ Report Successfully Resolved
    </h4>

    {tracking.resolved_at && (
      <p className="text-xs text-green-700 mt-2">
        Completed on: {formatDate(tracking.resolved_at)}
      </p>
    )}

  </div>
)}

              {/* Rejection Reason */}
              {isRejected && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">

                  <h4 className="font-bold text-red-700 mb-2">
                    Report Rejected
                  </h4>

                  <p className="text-sm text-red-700 whitespace-pre-wrap break-words">
                    {tracking.rejection_reason ||
                      "No rejection reason provided."}
                  </p>

                </div>
              )}

              {/* Maintenance Notes */}
              {!isResolved && !isRejected && tracking.repair_notes && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">

                  <h4 className="font-bold text-green-800 mb-2">
                    Latest Maintenance Update
                  </h4>

                  <p className="text-sm text-green-800 whitespace-pre-wrap break-words">
                    {tracking.repair_notes}
                  </p>

                </div>
              )}

              {/* Timeline */}
              <div>

                <h4 className="font-bold mb-4">
                  Report History
                </h4>

                <div

  className={`border-l-2 ml-2 pl-5 space-y-5 ${
    isResolved
      ? "border-green-500"
      : isRejected
      ? "border-red-400"
      : "border-kwift-yellow"
  }`}
>

                  {!(tracking.updates || []).some(
                    update => update.action === "Submitted"
                  ) && (
                    <div className="relative">

                      <span
  className={`absolute -left-[27px] top-1 w-3 h-3 rounded-full ${
    isResolved
      ? "bg-green-500"
      : "bg-kwift-yellow"
  }`}
/>
                      <p className="font-semibold text-sm">
                        Report Submitted
                      </p>

                      <p className="text-xs text-kwift-grey">
                        {formatDate(tracking.created_at)}
                      </p>

                    </div>
                  )}

                  {(tracking.updates || []).map((update) => (
                    <div key={update.id} className="relative">

                      <span
  className={`absolute -left-[27px] top-1 w-3 h-3 rounded-full ${
    update.new_status === "Resolved"
      ? "bg-green-600"
      : update.new_status === "Rejected"
      ? "bg-red-600"
      : isResolved
      ? "bg-green-500"
      : "bg-kwift-yellow"
  }`}
/>

                      <p className="font-semibold text-sm">
                        {update.action}
                      </p>

                      <p className="text-xs text-kwift-grey">
                        {formatDate(update.created_at)}
                      </p>

                      {update.previous_status !== update.new_status && (
                        <p className="text-xs mt-1">
                          {update.previous_status || "Submitted"}
                          {" → "}
                          {update.new_status}
                        </p>
                      )}

                      {update.notes && (
                        <p className="text-sm text-kwift-grey mt-2 whitespace-pre-wrap break-words">
                          {update.notes}
                        </p>
                      )}

                    </div>
                  ))}

                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}

export default ReportTracking;