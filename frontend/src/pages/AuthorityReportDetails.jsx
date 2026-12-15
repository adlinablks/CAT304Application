import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/authority/infrastructure";

const STATUS_COLORS = {
  "Pending Review": "bg-amber-100 text-amber-800",
  Verified: "bg-purple-100 text-purple-800",
  Assigned: "bg-blue-100 text-blue-800",
  "In Progress": "bg-orange-100 text-orange-800",
  Resolved: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

function AuthorityReportDetails({
  reportId,
  onBack,
  onLogout,
}) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState("");

  async function loadReport() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/reports/${reportId}`,
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load report.");
      }

      setReport(data.report);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, [reportId]);

  function formatDate(date) {
    return date
      ? new Date(date).toLocaleString("en-MY")
      : "-";
  }

  async function performAction(action) {
    if (processing) return;

    setError("");
    setMessage("");

    if (
      (action === "progress" || action === "resolve") &&
      !notes.trim()
    ) {
      setError("Please enter maintenance notes.");
      return;
    }

    const confirmations = {
      acknowledge: "Acknowledge this report?",
      start: "Start maintenance work?",
      resolve: "Mark this report as resolved?",
    };

    if (
      confirmations[action] &&
      !window.confirm(confirmations[action])
    ) {
      return;
    }

    setProcessing(true);

    try {
      const response = await fetch(
        `${API_URL}/reports/${reportId}/${action}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notes: notes.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Action failed.");
      }

      setMessage(data.message);
      setNotes("");

      await loadReport();

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  }

  const canAcknowledge =
    report?.status === "Assigned" &&
    !report?.acknowledged_at;

  const canStart =
    report?.status === "Assigned" &&
    Boolean(report?.acknowledged_at);

  const canUpdate =
    report?.status === "In Progress";

  const displayId = `RPT-${String(reportId)
    .slice(0, 8)
    .toUpperCase()}`;

  const mapUrl = report
    ? `https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=18/${report.latitude}/${report.longitude}`
    : "";

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Header */}
      <header className="bg-kwift-black text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3">

          <div>
            <h1 className="text-2xl font-bold">
              KWIFT<span className="text-kwift-yellow">.</span>
            </h1>

            <p className="text-sm text-gray-300">
              Authority Report Details
            </p>
          </div>

          <button
            onClick={onLogout}
            disabled={processing}
            className="bg-kwift-yellow text-black px-5 py-2 rounded-lg font-semibold"
          >
            Logout
          </button>

        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">

        <button
          onClick={onBack}
          disabled={processing}
          className="mb-5 font-semibold text-kwift-black"
        >
          ← Back to Assigned Reports
        </button>

        {message && (
          <div className="bg-green-100 text-green-800 rounded-xl p-4 mb-5">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 rounded-xl p-4 mb-5">
            {error}
          </div>
        )}

        {loading && (
          <p className="text-center text-kwift-grey py-10">
            Loading report...
          </p>
        )}

        {!loading && report && (
          <div className="grid lg:grid-cols-3 gap-6">

            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">

              {/* Report Information */}
              <section className="bg-white border border-kwift-border rounded-2xl p-6">

                <p className="text-sm text-kwift-grey font-semibold">
                  #{displayId}
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  {report.category}
                </h2>

                <div className="flex flex-wrap gap-3 mt-4">

                  <span
  className={`px-3 py-1 rounded-full font-semibold text-sm ${
    STATUS_COLORS[report.status] ||
    "bg-gray-100 text-gray-700"
  }`}
>
  {report.status}
</span>

                  <span className="bg-gray-100 px-3 py-1 rounded-full font-semibold text-sm">
                    Priority: {report.priority || "-"}
                  </span>

                </div>

                <h3 className="font-bold mt-6 mb-2">
                  Description
                </h3>

                <p className="text-kwift-grey whitespace-pre-wrap break-words">
                  {report.description}
                </p>

                <div className="border-t border-kwift-border mt-5 pt-4 space-y-2 text-sm">

                  <p>
                    <strong>Assigned Authority: </strong>
                    {report.authority_name}
                  </p>

                  <p>
                    <strong>Submitted: </strong>
                    {formatDate(report.created_at)}
                  </p>

                  <p>
                    <strong>Assigned: </strong>
                    {formatDate(report.assigned_at)}
                  </p>

                  <p>
                    <strong>Acknowledged: </strong>
                    {formatDate(report.acknowledged_at)}
                  </p>

                  <p>
                    <strong>Resolved: </strong>
                    {formatDate(report.resolved_at)}
                  </p>

                </div>
              </section>

              {/* Location */}
              <section className="bg-white border border-kwift-border rounded-2xl p-6">

                <h3 className="text-xl font-bold mb-4">
                  Incident Location
                </h3>

                <div className="space-y-3 text-sm">

                  <p>
                    <strong>Location: </strong>
                    {report.location_name || "-"}
                  </p>

                  <p>
                    <strong>Address: </strong>
                    {report.location_address || "-"}
                  </p>

                  <p>
                    <strong>Additional Details: </strong>
                    {report.location_details || "-"}
                  </p>

                  <p>
                    <strong>Latitude: </strong>
                    {report.latitude}
                  </p>

                  <p>
                    <strong>Longitude: </strong>
                    {report.longitude}
                  </p>

                </div>

                {report.latitude != null &&
                  report.longitude != null && (
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-5 bg-kwift-yellow text-black px-5 py-3 rounded-lg font-semibold"
                    >
                      View Location on Map →
                    </a>
                  )}

              </section>

              {/* Multimedia Evidence */}
              <section className="bg-white border border-kwift-border rounded-2xl p-6">

                <h3 className="text-xl font-bold mb-4">
                  Multimedia Evidence
                </h3>

                {!report.media?.length && (
                  <p className="text-sm text-kwift-grey">
                    No multimedia evidence provided.
                  </p>
                )}

                <div className="grid sm:grid-cols-2 gap-4">

                  {(report.media || []).map((media) => (
                    <div
                      key={media.id}
                      className="border border-kwift-border rounded-xl overflow-hidden p-3"
                    >

                      {media.media_type === "photo" && media.url && (
                        <a
                          href={media.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img
                            src={media.url}
                            alt="Infrastructure evidence"
                            className="w-full h-48 object-contain rounded-lg bg-gray-100"
                          />
                        </a>
                      )}

                      {media.media_type === "video" && media.url && (
                        <video
                          src={media.url}
                          controls
                          preload="metadata"
                          className="w-full rounded-lg"
                        />
                      )}

                      {media.media_type === "audio" && media.url && (
                        <audio
                          src={media.url}
                          controls
                          preload="metadata"
                          className="w-full"
                        />
                      )}

                      {!media.url && (
                        <p className="text-sm text-red-600">
                          Evidence currently unavailable.
                        </p>
                      )}

                      <p className="text-xs text-kwift-grey mt-2 break-all">
                        {media.file_name}
                      </p>

                    </div>
                  ))}
                </div>

              </section>

              {/* Report History */}
              <section className="bg-white border border-kwift-border rounded-2xl p-6">

                <h3 className="text-xl font-bold mb-5">
                  Report History
                </h3>

                <div className="border-l-2 border-kwift-yellow ml-2 pl-6 space-y-6">

                  {!(report.updates || []).some(
                    (update) => update.action === "Submitted"
                  ) && (
                    <div className="relative">

                      <span className="absolute -left-[31px] top-1 w-3 h-3 bg-kwift-yellow rounded-full" />

                      <p className="font-semibold">
                        Report Submitted
                      </p>

                      <p className="text-xs text-kwift-grey">
                        {formatDate(report.created_at)}
                      </p>

                    </div>
                  )}

                  {(report.updates || []).map((update) => (
                    <div key={update.id} className="relative">

                      <span className="absolute -left-[31px] top-1 w-3 h-3 bg-kwift-yellow rounded-full" />

                      <p className="font-semibold">
                        {update.action}
                      </p>

                      <p className="text-xs text-kwift-grey">
                        {formatDate(update.created_at)}
                      </p>

                      {update.previous_status !== update.new_status && (
                        <p className="text-sm mt-1">
                          {update.previous_status || "Submitted"}
                          {" → "}
                          {update.new_status}
                        </p>
                      )}

                      {update.updated_by_name && (
                        <p className="text-xs text-kwift-grey mt-1">
                          By: {update.updated_by_name}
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
              </section>

            </div>

            {/* Right Column */}
            <div className="space-y-6">

              {/* Maintenance Controls */}
              <section className="bg-white border border-kwift-border rounded-2xl p-6">

                <h3 className="text-xl font-bold mb-5">
                  Maintenance Management
                </h3>

                <p className="text-sm text-kwift-grey">
                  Current Status
                </p>

                <p className="text-xl font-bold mt-1 mb-5">
                  {report.status}
                </p>

                {canAcknowledge && (
                  <>
                    <p className="text-sm text-kwift-grey mb-4">
                      Confirm that your authority has received
                      this infrastructure report.
                    </p>

                    <button
                      onClick={() => performAction("acknowledge")}
                      disabled={processing}
                      className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
                    >
                      Acknowledge Report
                    </button>
                  </>
                )}

                {canStart && (
                  <>
                    <div className="bg-green-50 text-green-700 rounded-lg p-3 text-sm mb-4">
                      Report acknowledged successfully.
                    </div>

                    <button
                      onClick={() => performAction("start")}
                      disabled={processing}
                      className="w-full bg-kwift-yellow text-black py-3 rounded-lg font-semibold disabled:opacity-50"
                    >
                      Start Maintenance
                    </button>
                  </>
                )}

                {canUpdate && (
                  <>
                    <label className="text-sm font-semibold">
                      Maintenance Notes
                    </label>

                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      maxLength={2000}
                      rows={6}
                      disabled={processing}
                      placeholder="Describe the maintenance progress or completed repairs..."
                      className="w-full border border-kwift-border rounded-lg p-3 mt-2 text-sm"
                    />

                    <p className="text-xs text-kwift-grey text-right mt-1">
                      {notes.length}/2000
                    </p>

                    <button
                      onClick={() => performAction("progress")}
                      disabled={processing || !notes.trim()}
                      className="w-full mt-4 bg-kwift-yellow text-black py-3 rounded-lg font-semibold disabled:opacity-50"
                    >
                      Update Progress
                    </button>

                    <button
                      onClick={() => performAction("resolve")}
                      disabled={processing || !notes.trim()}
                      className="w-full mt-3 bg-green-600 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
                    >
                      Mark as Resolved
                    </button>

                    <p className="text-xs text-kwift-grey mt-3">
                      Resolution requires notes describing
                      the completed maintenance work.
                    </p>
                  </>
                )}

                {report.status === "Resolved" && (
                  <div className="bg-green-100 text-green-800 rounded-xl p-4">

                    <p className="font-bold">
                      Maintenance Completed
                    </p>

                    <p className="text-sm mt-2">
                      Resolved on {formatDate(report.resolved_at)}
                    </p>

                  </div>
                )}

                {processing && (
                  <p className="text-sm text-kwift-grey mt-4 text-center">
                    Processing update...
                  </p>
                )}

              </section>

              {/* Latest Repair Notes */}
              <section className="bg-white border border-kwift-border rounded-2xl p-6">

                <h3 className="text-lg font-bold mb-4">
                  Latest Maintenance Update
                </h3>

                <p className="text-sm text-kwift-grey whitespace-pre-wrap break-words">
                  {report.repair_notes ||
                    "No maintenance updates provided yet."}
                </p>

                <p className="text-xs text-kwift-grey mt-4">
                  Last updated: {formatDate(report.updated_at)}
                </p>

              </section>

            </div>

          </div>
        )}

      </main>
    </div>
  );
}

export default AuthorityReportDetails;