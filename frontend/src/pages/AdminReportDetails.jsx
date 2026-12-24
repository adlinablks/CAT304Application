import API_BASE_URL from "../config/api.js";
import { useEffect, useState } from "react";

import PhotoPreview from "./PhotoPreview";
import VideoPreview from "./VideoPreview";
import AudioPreview from "./AudioPreview";

const API_URL =
  `${API_BASE_URL}/api/admin/infrastructure`;

const CATEGORIES = [
  "Landslide",
  "Burst Pipe",
  "Drainage Issues",
  "Broken Culvert",
  "Damaged River Bank",
  "Silt Accumulation",
  "Poor Water Supply Quality",
  "Other"
];

const PRIORITIES = [
  "Low",
  "Medium",
  "High",
  "Critical"
];

function AdminReportDetails({ reportId, onBack }) {

  const [report, setReport] = useState(null);
  const [authorities, setAuthorities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [authorityId, setAuthorityId] = useState("");

  // Retrieve report details
  async function loadReport() {

    setLoading(true);
    setError("");

    try {

      const response = await fetch(
        `${API_URL}/reports/${reportId}`,
        {
          credentials: "include"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to retrieve report."
        );
      }

      setReport(data.report);

      setCategory(data.report.category || "");
      setPriority(data.report.priority || "");

      setAuthorityId(
        data.report.assigned_authority_id
          ? String(data.report.assigned_authority_id)
          : ""
      );

    } catch (error) {

      setError(error.message);

    } finally {

      setLoading(false);

    }
  }

  // Retrieve authorities from the authority directory
async function loadAuthorities(confirmedCategory) {
  setAuthorities([]);

  if (!confirmedCategory) return;

  try {
    const response = await fetch(
      `${API_URL}/authorities?category=${encodeURIComponent(
        confirmedCategory
      )}`,
      {
        credentials: "include"
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to retrieve authorities."
      );
    }

    setAuthorities(data.authorities || []);

  } catch (error) {
    setAuthorities([]);
    setError(error.message);
  }
}

  useEffect(() => {
  loadReport();
}, [reportId]);


useEffect(() => {
  setAuthorityId("");

  if (report?.status === "Verified") {
    loadAuthorities(report.category);
  } else {
    setAuthorities([]);
  }

}, [report?.id, report?.category, report?.status]);

  // Perform administrator actions
  async function performAction(action, body) {

    if (processing) return;

    setProcessing(true);
    setError("");
    setMessage("");

    try {

      const response = await fetch(
        `${API_URL}/reports/${reportId}/${action}`,
        {
          method: "POST",
          credentials: "include",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify(body)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to complete action."
        );
      }

      setMessage(data.message);
      setRejectionReason("");

      await loadReport();

    } catch (error) {

      setError(error.message);

    } finally {

      setProcessing(false);

    }
  }

  // Verify and classify report
  function handleVerify() {

    setMessage("");

    if (!category || !priority) {

      setError(
        "Please select the report category and priority."
      );

      return;
    }

    if (!window.confirm("Verify this report?")) {
      return;
    }

    performAction("verify", {
      category: category,
      priority: priority
    });
  }

  // Reject report
  function handleReject() {

    setMessage("");

    if (!rejectionReason.trim()) {

      setError("Please provide a rejection reason.");

      return;
    }

    if (!window.confirm("Reject this report?")) {
      return;
    }

    performAction("reject", {
      reason: rejectionReason.trim()
    });
  }

  // Assign report to authority
  function handleAssign() {

    setMessage("");

    if (!authorityId) {

      setError("Please select a responsible authority.");

      return;
    }

    if (!window.confirm("Assign this report to the selected authority?")) {
      return;
    }

    performAction("assign", {
      authority_id: Number(authorityId)
    });
  }

  // Convert backend media records
  function formatMedia(item) {

    return {
      id: item.id,
      name: item.file_name,
      size: item.file_size,
      type: item.mime_type,
      url: item.url
    };
  }

  function formatDate(date) {

    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-MY");
  }

  function getStatusColour(status) {

    switch (status) {

      case "Pending Review":
        return "bg-amber-100 text-amber-800";

      case "Verified":
        return "bg-purple-100 text-purple-800";

      case "Assigned":
        return "bg-blue-100 text-blue-800";

      case "In Progress":
        return "bg-orange-100 text-orange-800";

      case "Resolved":
        return "bg-green-100 text-green-800";

      case "Rejected":
        return "bg-red-100 text-red-800";

      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  const photos = (report?.media || [])
    .filter((item) => item.media_type === "photo")
    .map(formatMedia);

  const videos = (report?.media || [])
    .filter((item) => item.media_type === "video")
    .map(formatMedia);

  const audioFiles = (report?.media || [])
    .filter((item) => item.media_type === "audio")
    .map(formatMedia);

  const selectedAuthority = authorities.find(
    (authority) =>
      String(authority.id) === authorityId
  );

  return (

    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
      <header className="bg-kwift-black text-white">

        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center gap-4">

          <div>

            <h1 className="text-2xl font-bold">
              KWIFT
              <span className="text-kwift-yellow ml-2">
                ADMIN
              </span>
            </h1>

            <p className="text-sm text-gray-300 mt-1">
              Infrastructure Report Review
            </p>

          </div>

          <button
            onClick={onBack}
            disabled={processing}
            className="bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg disabled:opacity-50"
          >
            Back to Reports
          </button>

        </div>

      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">

        <h2 className="text-3xl font-bold mb-6">
          Report Details
        </h2>

        {/* Loading Message */}
        {loading && (

          <div className="bg-white border border-kwift-border rounded-xl p-8 text-center">
            Loading report details...
          </div>

        )}

        {/* Success Message */}
        {message && (

          <div
            role="status"
            className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4 mb-5"
          >
            {message}
          </div>

        )}

        {/* Error Message */}
        {error && (

          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-5"
          >
            {error}
          </div>

        )}

        {processing && (

          <p className="text-sm text-kwift-grey mb-4">
            Processing administrator action...
          </p>

        )}

        {!loading && report && (

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">

              {/* Report Information */}
              <section className="bg-white border border-kwift-border rounded-xl p-6">

                <div className="flex justify-between items-center gap-2 mb-4">

                  <p className="text-xs text-kwift-grey">
                    #RPT-{report.id.slice(0, 8).toUpperCase()}
                  </p>

                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${getStatusColour(report.status)}`}
                  >
                    {report.status}
                  </span>

                </div>

                <h3 className="text-2xl font-bold">
                  {report.category}
                </h3>

                <p className="text-sm text-kwift-grey mt-3 whitespace-pre-wrap break-words">
                  {report.description}
                </p>

                <div className="grid grid-cols-2 gap-4 mt-5">

                  <div>

                    <p className="text-xs text-kwift-grey">
                      Priority
                    </p>

                    <p className="font-semibold">
                      {report.priority || "Not classified"}
                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-kwift-grey">
                      Submitted At
                    </p>

                    <p className="text-sm">
                      {formatDate(report.created_at)}
                    </p>

                  </div>

                </div>

              </section>

              {/* Resident Information */}
              <section className="bg-white border border-kwift-border rounded-xl p-6">

                <h3 className="text-lg font-bold mb-4">
                  Resident Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>

                    <p className="text-xs text-kwift-grey">
                      Full Name
                    </p>

                    <p className="font-semibold">
                      {report.resident_name || "Not available"}
                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-kwift-grey">
                      Email
                    </p>

                    <p className="text-sm break-all">
                      {report.resident_email || "Not available"}
                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-kwift-grey">
                      Phone Number
                    </p>

                    <p className="text-sm">
                      {report.resident_phone || "Not available"}
                    </p>

                  </div>

                </div>

              </section>

              {/* Incident Location */}
              <section className="bg-white border border-kwift-border rounded-xl p-6">

                <h3 className="text-lg font-bold mb-4">
                  Incident Location
                </h3>

                <p className="font-semibold">
                  📍 {report.location_name || "Selected Location"}
                </p>

                <p className="text-sm text-kwift-grey mt-2">
                  {report.location_address}
                </p>

                {report.location_details && (

                  <div className="mt-4">

                    <p className="text-xs font-semibold">
                      Additional Location Details
                    </p>

                    <p className="text-sm text-kwift-grey mt-1">
                      {report.location_details}
                    </p>

                  </div>

                )}

                <div className="text-xs text-kwift-grey mt-4">

                  <p>Latitude: {report.latitude}</p>

                  <p>Longitude: {report.longitude}</p>

                </div>

                {report.latitude != null &&
                  report.longitude != null && (

                  <a
                    href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=18/${report.latitude}/${report.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg mt-4"
                  >
                    View Location on Map →
                  </a>

                )}

              </section>

              {/* Multimedia Evidence */}
              <section className="bg-white border border-kwift-border rounded-xl p-6">

                <h3 className="text-lg font-bold mb-4">
                  Multimedia Evidence
                </h3>

                {photos.length === 0 &&
                  videos.length === 0 &&
                  audioFiles.length === 0 && (

                  <p className="text-sm text-kwift-grey">
                    No multimedia evidence was provided.
                  </p>

                )}

                {/* Photos */}
                {photos.length > 0 && (

                  <div className="mb-5">

                    <p className="text-sm font-semibold mb-3">
                      Photo Evidence ({photos.length})
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">

                      {photos.map((photo) => (

                        <PhotoPreview
                          key={photo.id}
                          photo={photo}
                        />

                      ))}

                    </div>

                  </div>

                )}

                {/* Videos */}
                {videos.length > 0 && (

                  <div className="mb-5">

                    <p className="text-sm font-semibold mb-3">
                      Video Evidence
                    </p>

                    {videos.map((video) => (

                      <VideoPreview
                        key={video.id}
                        video={video}
                      />

                    ))}

                  </div>

                )}

                {/* Voice Recordings */}
                {audioFiles.length > 0 && (

                  <div>

                    <p className="text-sm font-semibold mb-3">
                      Voice Evidence
                    </p>

                    {audioFiles.map((audio) => (

                      <AudioPreview
                        key={audio.id}
                        audio={audio}
                      />

                    ))}

                  </div>

                )}

              </section>

              {/* Report History */}
              <section className="bg-white border border-kwift-border rounded-xl p-6">

                <h3 className="text-lg font-bold mb-5">
                  Report History
                </h3>

                <div className="border-l-2 border-kwift-yellow ml-2 pl-5 space-y-6">

                  {/* Original Submission */}
                  {!(report.updates || []).some(
                    (update) => update.action === "Submitted"
                  ) && (

                    <div>

                      <p className="font-semibold">
                        Report Submitted
                      </p>

                      <p className="text-sm text-kwift-grey mt-1">
                        Submitted by {report.resident_name}
                      </p>

                      <p className="text-xs text-kwift-grey mt-2">
                        {formatDate(report.created_at)}
                      </p>

                    </div>

                  )}

                  {(report.updates || []).map((update) => (

                    <div key={update.id}>

                      <p className="font-semibold">
                        {update.action}
                      </p>

                      {update.previous_status &&
                        update.previous_status !== update.new_status && (

                        <p className="text-xs text-kwift-grey mt-1">
                          {update.previous_status} → {update.new_status}
                        </p>

                      )}

                      {update.notes && (

                        <p className="text-sm mt-2 whitespace-pre-wrap break-words">
                          {update.notes}
                        </p>

                      )}

                      <p className="text-xs text-kwift-grey mt-2">
                        Updated by {update.updated_by_name || "Authorised staff"}
                      </p>

                      <p className="text-xs text-kwift-grey mt-1">
                        {formatDate(update.created_at)}
                      </p>

                    </div>

                  ))}

                </div>

              </section>

            </div>

            {/* Right Column - Administrator Actions */}
            <div className="space-y-6">

              {/* Verify and Classify */}
              <section className="bg-white border border-kwift-border rounded-xl p-5">

                <h3 className="text-lg font-bold mb-4">
                  Report Classification
                </h3>

                <label className="block text-sm font-semibold mb-2">
                  Confirmed Category
                </label>

                <select
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value)
                  }
                  disabled={
                    processing ||
                    report.status !== "Pending Review"
                  }
                  className="w-full border border-kwift-border rounded-lg p-3 bg-white disabled:bg-gray-100"
                >

                  <option value="">
                    Select category
                  </option>

                  {CATEGORIES.map((item) => (

                    <option key={item} value={item}>
                      {item}
                    </option>

                  ))}

                </select>

                <label className="block text-sm font-semibold mt-4 mb-2">
                  Priority Level
                </label>

                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value)
                  }
                  disabled={
                    processing ||
                    report.status !== "Pending Review"
                  }
                  className="w-full border border-kwift-border rounded-lg p-3 bg-white disabled:bg-gray-100"
                >

                  <option value="">
                    Select priority
                  </option>

                  {PRIORITIES.map((item) => (

                    <option key={item} value={item}>
                      {item}
                    </option>

                  ))}

                </select>

                {report.status === "Pending Review" ? (

                  <button
                    onClick={handleVerify}
                    disabled={processing}
                    className="w-full bg-green-700 text-white font-semibold rounded-lg p-3 mt-5 disabled:opacity-50"
                  >
                    Verify Report
                  </button>

                ) : (

                  <p className="text-xs text-kwift-grey mt-4">
                    Classification is locked because this report is no longer pending review.
                  </p>

                )}

              </section>

              {/* Reject Report */}
              {["Pending Review", "Verified"].includes(
                report.status
              ) && (

                <section className="bg-white border border-kwift-border rounded-xl p-5">

                  <h3 className="text-lg font-bold mb-3">
                    Reject Report
                  </h3>

                  <p className="text-sm text-kwift-grey mb-3">
                    Provide a reason if the report is invalid or cannot be verified.
                  </p>

                  <textarea
                    value={rejectionReason}
                    onChange={(event) =>
                      setRejectionReason(event.target.value)
                    }
                    disabled={processing}
                    maxLength={2000}
                    rows={4}
                    placeholder="Enter rejection reason..."
                    className="w-full border border-kwift-border rounded-lg p-3 resize-y"
                  />

                  <button
                    onClick={handleReject}
                    disabled={processing}
                    className="w-full bg-kwift-red text-white font-semibold rounded-lg p-3 mt-3 disabled:opacity-50"
                  >
                    Reject Report
                  </button>

                </section>

              )}

              {/* Display Rejection Reason */}
              {report.status === "Rejected" && (

                <section className="bg-red-50 border border-red-200 rounded-xl p-5">

                  <h3 className="font-bold text-red-800 mb-3">
                    Rejection Reason
                  </h3>

                  <p className="text-sm text-red-700 break-words">
                    {report.rejection_reason || "Not provided"}
                  </p>

                </section>

              )}

              {/* Authority Assignment */}
              <section className="bg-white border border-kwift-border rounded-xl p-5">

                <h3 className="text-lg font-bold mb-4">
                  Authority Assignment
                </h3>

                {report.status === "Verified" ? (

                  <>

                    <label className="block text-sm font-semibold mb-2">
                      Responsible Authority
                    </label>

                    <div className="bg-kwift-cream border border-kwift-border rounded-lg p-3 mb-4">

  <p className="text-xs text-kwift-grey">
    Confirmed Category
  </p>

  <p className="font-semibold mt-1">
    {report.category}
  </p>

  <p className="text-xs text-kwift-grey mt-2">
    Only authorities eligible for this report category
    are displayed. Select the organisation responsible
    for the incident location and infrastructure.
  </p>

</div>

                    <select
                      value={authorityId}
                      onChange={(event) =>
                        setAuthorityId(event.target.value)
                      }
                      disabled={processing}
                      className="w-full border border-kwift-border rounded-lg p-3 bg-white"
                    >

                      <option value="">
                        Select an authority
                      </option>

                      {authorities.map((authority) => (

                        <option
                          key={authority.id}
                          value={String(authority.id)}
                        >
                          {authority.name}
                        </option>

                      ))}

                    </select>

                    {authorities.length === 0 && (

                      <p className="text-xs text-kwift-red mt-3">
                        No eligible authorities are available.
                      </p>

                    )}

                    {selectedAuthority && (

                      <div className="bg-kwift-cream border border-kwift-border rounded-lg p-4 mt-4">

                        <p className="text-sm font-semibold">
                          {selectedAuthority.name}
                        </p>

                        <p className="text-xs text-kwift-grey mt-2">
                          Area: {selectedAuthority.area}
                        </p>

                        <p className="text-xs text-kwift-grey mt-2">
                          {selectedAuthority.address}
                        </p>

                        <p className="text-xs text-kwift-grey mt-2">
                          Contact: {selectedAuthority.contact || "Not available"}
                        </p>

                      </div>

                    )}

                    <button
                      onClick={handleAssign}
                      disabled={
                        processing ||
                        authorities.length === 0 ||
                        !selectedAuthority
                      }
                      className="w-full bg-kwift-yellow text-kwift-black font-semibold rounded-lg p-3 mt-5 disabled:opacity-50"
                    >
                      Assign Report
                    </button>

                  </>

                ) : report.assigned_authority_id ? (

                  <div>

                    <p className="text-xs text-kwift-grey">
                      Assigned Authority
                    </p>

                    <p className="font-semibold mt-2">
                      {report.authority_name}
                    </p>

                    <p className="text-xs text-kwift-grey mt-3">
                      Assigned At
                    </p>

                    <p className="text-sm">
                      {formatDate(report.assigned_at)}
                    </p>

                    <p className="text-xs text-kwift-grey mt-3">
                      Acknowledgement
                    </p>

                    <p className="text-sm">

                      {report.acknowledged_at
                        ? formatDate(report.acknowledged_at)
                        : "Awaiting acknowledgement"}

                    </p>

                  </div>

                ) : (

                  <p className="text-sm text-kwift-grey">

                    {report.status === "Rejected"
                      ? "Rejected reports cannot be assigned."
                      : "Verify the report before assigning an authority."}

                  </p>

                )}

              </section>

              {/* Maintenance Progress */}
              {report.assigned_authority_id && (

                <section className="bg-white border border-kwift-border rounded-xl p-5">

                  <h3 className="text-lg font-bold mb-4">
                    Maintenance Progress
                  </h3>

                  <p className="text-xs text-kwift-grey">
                    Current Status
                  </p>

                  <p className="font-semibold mt-1">
                    {report.status}
                  </p>

                  <p className="text-xs text-kwift-grey mt-4">
                    Latest Repair Notes
                  </p>

                  <p className="text-sm mt-1 break-words whitespace-pre-wrap">
                    {report.repair_notes || "No repair updates yet."}
                  </p>

                  {report.resolved_at && (

                    <div className="mt-4">

                      <p className="text-xs text-kwift-grey">
                        Resolved At
                      </p>

                      <p className="text-sm font-semibold text-green-700">
                        {formatDate(report.resolved_at)}
                      </p>

                    </div>

                  )}

                </section>

              )}

            </div>

          </div>

        )}

      </main>

    </div>

  );
}

export default AdminReportDetails;