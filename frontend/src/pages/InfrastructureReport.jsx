import API_BASE_URL from "../config/api.js";
import { useState, useEffect } from "react";
import SubmitReport from "./SubmitReport";
import MyReports from "./MyReports";

const API_URL = `${API_BASE_URL}/api/infrastructure`;

function InfrastructureReport({ user, onBack, onLogout }) {

  const [currentPage, setCurrentPage] = useState("home");
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportsError, setReportsError] = useState("");


  function formatReport(report) {
  const media = (report.media || []).map((item) => ({
    id: item.id,
    name: item.file_name,
    size: item.file_size,
    type: item.mime_type,
    mediaType: item.media_type,
    url: item.url
  }));

  return {
    id: report.id,
    category: report.category,
    description: report.description,

    latitude: report.latitude,
    longitude: report.longitude,

    locationName: report.location_name,
    locationAddress: report.location_address,
    locationDetails: report.location_details,

    photos: media.filter(
      (item) => item.mediaType === "photo"
    ),

    video: media.find(
      (item) => item.mediaType === "video"
    ) || null,

    audio: media.find(
      (item) => item.mediaType === "audio"
    ) || null,

    status: report.status,
    priority: report.priority,

    date: new Date(report.created_at)
      .toLocaleDateString("en-MY")
  };
}

  // save a new report
async function handleNewReport(reportData) {
  const formData = new FormData();

  // Report information
  formData.append("category", reportData.category);
  formData.append("description", reportData.description);

  // reCAPTCHA verification token
  formData.append("captcha_token", reportData.captchaToken);

  // Incident location
  formData.append("latitude", String(reportData.latitude));
  formData.append("longitude", String(reportData.longitude));

  formData.append(
    "location_name",
    reportData.locationName || ""
  );

  formData.append(
    "location_address",
    reportData.locationAddress || ""
  );

  formData.append(
    "location_details",
    reportData.locationDetails || ""
  );

  // Optional photos
  (reportData.photos || []).forEach((photo) => {
    formData.append("photos", photo);
  });

  // Optional video
  if (reportData.video) {
    formData.append("video", reportData.video);
  }

  // Optional voice recording
  if (reportData.audio) {
    formData.append("audio", reportData.audio);
  }

  // Send report to Flask
  const response = await fetch(`${API_URL}/reports`, {
    method: "POST",
    credentials: "include",
    body: formData
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      (response.status === 413
        ? "Attachments exceed the upload limit."
        : "Unable to submit report.")
    );
  }

  // Navigate to My Reports after successful submission
  setCurrentPage("reports");
}

useEffect(() => {

  if (currentPage !== "reports") return;

  const controller = new AbortController();

  async function loadReports() {
    setLoadingReports(true);
    setReportsError("");
    setReports([]);

    try {
      const response = await fetch(`${API_URL}/reports`, {
        method: "GET",
        credentials: "include",
        signal: controller.signal
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to retrieve reports."
        );
      }

      if (!controller.signal.aborted) {
        setReports(
          (data.reports || []).map(formatReport)
        );
      }

    } catch (error) {

      if (!controller.signal.aborted) {
        setReportsError(error.message);
      }

    } finally {

      if (!controller.signal.aborted) {
        setLoadingReports(false);
      }
    }
  }

  loadReports();

  return () => controller.abort();

}, [currentPage]);

  // Navigate to Submit Report page
  if (currentPage === "submit") {
    return (
      <SubmitReport
        onBack={() => setCurrentPage("home")}
        onLogout={onLogout}
        onSubmitReport={handleNewReport}
      />
    );
  }

  // Navigate to My Reports page
  if (currentPage === "reports") {
  return (
    <MyReports
      reports={reports}
      loading={loadingReports}
      error={reportsError}
      onBack={() => setCurrentPage("home")}
      onLogout={onLogout}
      onNewReport={() => setCurrentPage("submit")}
    />
  );
}

  // Infrastructure Report Home Page
  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
<header className="bg-kwift-black text-white">
  <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">

    <div>
      <h1 className="text-2xl font-bold">
        KWIFT
      </h1>

      <p className="text-sm text-gray-300 mt-1">
        Infrastructure Report
      </p>
    </div>

    <button
      onClick={onBack}
      className="bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg"
    >
      Back to Dashboard
    </button>

  </div>
</header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">


        {/* Page Title */}
        <section className="mb-8">

          <h2 className="text-3xl font-bold text-kwift-black">
            Infrastructure Report
          </h2>

          <p className="text-kwift-grey mt-2">
            Report an issue or track your reports.
          </p>

        </section>

        {/* Reporting Options */}
        <section className="grid grid-cols-1 gap-4">

          {/* Submit New Report */}
          <button
            onClick={() => setCurrentPage("submit")}
            className="bg-white border border-kwift-border rounded-xl p-5 flex items-center gap-4 text-left hover:shadow-md transition"
          >

            <div className="bg-kwift-yellow rounded-lg p-4 text-2xl">
              📝
            </div>

            <div className="flex-1">

              <h3 className="text-lg font-bold text-kwift-black">
                Submit New Report
              </h3>

              <p className="text-sm text-kwift-grey mt-1">
                Report an infrastructure issue.
              </p>

            </div>

            <span className="text-xl text-kwift-grey">›</span>

          </button>

          {/* My Reports */}
          <button
            onClick={() => setCurrentPage("reports")}
            className="bg-white border border-kwift-border rounded-xl p-5 flex items-center gap-4 text-left hover:shadow-md transition"
          >

            <div className="bg-kwift-yellow/20 rounded-lg p-4 text-2xl">
              📋
            </div>

            <div className="flex-1">

              <h3 className="text-lg font-bold text-kwift-black">
                My Reports
              </h3>

              <p className="text-sm text-kwift-grey mt-1">
                Track your submitted reports.
              </p>

            </div>

            <span className="text-xl text-kwift-grey">›</span>

          </button>

        </section>

        {/* Footer */}
        <footer className="text-center text-xs text-kwift-grey mt-16 pb-6">
          © 2026 KWIFT
        </footer>

      </main>
    </div>
  );
}

export default InfrastructureReport;