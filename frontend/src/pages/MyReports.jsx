import PhotoPreview from "./PhotoPreview";
import VideoPreview from "./VideoPreview";
import AudioPreview from "./AudioPreview";
import ReportTracking from "../components/ReportTracking";

const STATUS_COLORS = {
  "Pending Review": "bg-amber-100 text-amber-800",
  Verified: "bg-purple-100 text-purple-800",
  Assigned: "bg-blue-100 text-blue-800",
  "In Progress": "bg-orange-100 text-orange-800",
  Resolved: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

function MyReports({
  reports,
  loading = false,
  error = "",
  onBack,
  onLogout,
  onNewReport
}) {

  const totalReports = reports.length;

// Group reports according to their current status
const activeReportList = reports.filter(
  (report) =>
    report.status !== "Resolved" &&
    report.status !== "Rejected"
);

const resolvedReportList = reports.filter(
  (report) => report.status === "Resolved"
);

const rejectedReportList = reports.filter(
  (report) => report.status === "Rejected"
);

// Report statistics
const activeReports = activeReportList.length;
const resolvedReports = resolvedReportList.length;
const rejectedReports = rejectedReportList.length;

// Report display sections
const reportSections = [
  {
    title: "Active Reports",
    reports: activeReportList,
    colour: "text-amber-700",
    badgeColour: "bg-amber-100 text-amber-800",
    emptyMessage: "You have no active reports.",
  },
  {
    title: "Resolved Reports History",
    reports: resolvedReportList,
    colour: "text-green-700",
    badgeColour: "bg-green-100 text-green-800",
    emptyMessage: "You have no resolved reports yet.",
  },
  {
    title: "Rejected Reports History",
    reports: rejectedReportList,
    colour: "text-red-700",
    badgeColour: "bg-red-100 text-red-800",
    emptyMessage: "You have no rejected reports.",
  },
];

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
      Back to Infrastructure Report
    </button>

  </div>
</header>

      <main className="max-w-7xl mx-auto px-6 py-8">


        <h2 className="text-3xl font-bold mb-6">
          My Reports
        </h2>

        {/* Loading Message */}
{loading && (
  <div className="bg-white border border-kwift-border rounded-lg p-5 text-center mb-4">
    <p className="text-sm text-kwift-grey">
      Loading your reports...
    </p>
  </div>
)}

{/* Retrieval Error */}
{error && (
  <div
    role="alert"
    className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4"
  >
    <p className="text-sm text-kwift-red">
      {error}
    </p>
  </div>
)}

        {/* Report Statistics */}
<section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">

  {/* Total Reports */}
  <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
    <p className="text-2xl font-bold">
      {totalReports}
    </p>

    <p className="text-sm text-kwift-grey">
      Total
    </p>
  </div>

  {/* Active Reports */}
  <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
    <p className="text-2xl font-bold text-amber-600">
      {activeReports}
    </p>

    <p className="text-sm text-kwift-grey">
      Active
    </p>
  </div>

  {/* Resolved Reports */}
  <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
    <p className="text-2xl font-bold text-green-700">
      {resolvedReports}
    </p>

    <p className="text-sm text-kwift-grey">
      Resolved
    </p>
  </div>

  {/* Rejected Reports */}
  <div className="bg-white border border-kwift-border rounded-xl p-4 text-center">
    <p className="text-2xl font-bold text-red-700">
      {rejectedReports}
    </p>

    <p className="text-sm text-kwift-grey">
      Rejected
    </p>
  </div>

</section>

        {/* Report List */}
        <section className="space-y-4">

          {loading || error ? null : reports.length === 0 ? (

            <div className="bg-white border border-kwift-border rounded-xl p-8 text-center">
              <p className="text-4xl mb-3">📋</p>

              <h3 className="font-bold">
                No reports yet
              </h3>

              <p className="text-sm text-kwift-grey mt-2">
                Your submitted reports will appear here.
              </p>
            </div>

          ) : (

            reportSections.map((section) => (

  <section key={section.title} className="mb-10">

    {/* Section Heading */}
    <div className="border-b border-kwift-border pb-4 mb-4">

      <div className="flex items-center gap-3 flex-wrap">

        <h3 className={`text-xl font-bold ${section.colour}`}>
          {section.title}
        </h3>

        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full ${
            section.badgeColour
          }`}
        >
          {section.reports.length}{" "}
          {section.reports.length === 1 ? "report" : "reports"}
        </span>

      </div>

      <p className="text-sm text-kwift-grey mt-2">
        {section.description}
      </p>

    </div>

    {/* Empty Section */}
    {section.reports.length === 0 ? (

      <div className="bg-white border border-kwift-border rounded-xl p-6 text-center">

        <p className="text-sm text-kwift-grey">
          {section.emptyMessage}
        </p>

      </div>

    ) : (

      <div className="space-y-4">

        {section.reports.map((report) => (

              <div
                key={report.id}
                className="bg-white border border-kwift-border rounded-xl p-5"
              >

                <div className="flex justify-between items-center gap-2 mb-3">

                  <p className="text-xs text-kwift-grey">
  #{report.id.startsWith("RPT-")
    ? report.id
    : `RPT-${report.id.slice(0, 8).toUpperCase()}`}
</p>

                  <span
  className={`text-xs font-medium px-3 py-1 rounded-full ${
    STATUS_COLORS[report.status] ||
    "bg-gray-100 text-gray-700"
  }`}
>
  {report.status}
</span>

                </div>

                <h3 className="text-lg font-bold">
                  {report.category}
                </h3>

          

               {/* Incident Location */}
{report.latitude != null &&
 report.longitude != null && (

  <div className="mt-4 border-t border-kwift-border pt-3">

    <p className="text-sm font-semibold">
      📍 {report.locationName || "Selected Location"}
    </p>

    {report.locationAddress && (
      <p className="text-sm text-kwift-grey mt-1">
        {report.locationAddress}
      </p>
    )}

    {report.locationDetails && (
      <div className="mt-2">
        <p className="text-xs font-semibold">
          Additional Location Details:
        </p>

        <p className="text-sm text-kwift-grey">
          {report.locationDetails}
        </p>
      </div>
    )}

    <div className="text-xs text-kwift-grey mt-2">
      <p>Latitude: {report.latitude.toFixed(6)}</p>
      <p>Longitude: {report.longitude.toFixed(6)}</p>
    </div>

    <a
      href={`https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=18/${report.latitude}/${report.longitude}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block text-sm font-semibold text-kwift-red mt-3"
    >
      View Location →
    </a>

  </div>
)}

{/* Photo Evidence */}
{report.photos?.length > 0 && (
  <div className="mt-4 border-t border-kwift-border pt-3">

    <p className="text-sm font-semibold mb-3">
      Photo Evidence ({report.photos.length})
    </p>

    <div className="grid grid-cols-3 gap-3">

      {report.photos.map((photo, index) => (
        <PhotoPreview
          key={index}
          photo={photo}
        />
      ))}

    </div>

  </div>
)}

{/* Video Evidence */}
{report.video && (
  <div className="mt-4 border-t border-kwift-border pt-3">

    <p className="text-sm font-semibold mb-3">
      Video Evidence
    </p>

    <VideoPreview video={report.video} />

  </div>
)}

{/* Voice Evidence */}
{report.audio && (
  <div className="mt-4 border-t border-kwift-border pt-3">

    <p className="text-sm font-semibold mb-3">
      Voice Evidence
    </p>

    <AudioPreview audio={report.audio} />

  </div>
)}

                <p className="text-xs text-kwift-grey mt-4">
                {report.date}
                </p>

{/* Report Progress Tracking */}
<ReportTracking
  reportId={report.id}
  reportStatus={report.status}
/>

              </div>

            ))}

          </div>

        )}

      </section>

    ))

  )}

</section>

        {/* New Report Button */}
        <button
          onClick={onNewReport}
          className="w-full bg-kwift-yellow font-bold rounded-lg p-3 mt-6"
        >
          + Submit New Report
        </button>

      </main>
    </div>
  );
}

export default MyReports;