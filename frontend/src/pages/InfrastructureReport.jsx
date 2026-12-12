import { useState } from "react";
import SubmitReport from "./SubmitReport";
import MyReports from "./MyReports";

function InfrastructureReport({ user, onBack, onLogout }) {

  const [currentPage, setCurrentPage] = useState("home");
  const [reports, setReports] = useState([]);

  // save a new report
 function handleNewReport(reportData) {
  const newReport = {

    id: "RPT-" + crypto.randomUUID().slice(0, 8),

    category: reportData.category,
    description: reportData.description,

    latitude: reportData.latitude,
    longitude: reportData.longitude,

    locationName: reportData.locationName,
    locationAddress: reportData.locationAddress,
    locationDetails: reportData.locationDetails,

    photos: reportData.photos || [],
    video: reportData.video || null,
    audio: reportData.audio || null,

    status: "Pending Review",

    date: new Date().toLocaleDateString("en-MY")
  };

  setReports((previousReports) => [
    newReport,
    ...previousReports
  ]);

  setCurrentPage("reports");
}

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