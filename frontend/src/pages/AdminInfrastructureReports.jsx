import API_BASE_URL from "../config/api.js";
import { useEffect, useState } from "react";

const API_URL =
  `${API_BASE_URL}/api/admin/infrastructure`;

const STATUSES = [
  "All",
  "Pending Review",
  "Verified",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected"
];

const PRIORITIES = [
  "All",
  "Low",
  "Medium",
  "High",
  "Critical"
];

function AdminInfrastructureReports({
  onBack,
  onViewReport
}) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  // Retrieve all infrastructure reports
  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/reports`,
        {
          credentials: "include"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to retrieve reports."
        );
      }

      setReports(data.reports || []);

    } catch (error) {
      setError(error.message);

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  // Report statistics
  const totalReports = reports.length;

  const pendingReports = reports.filter(
    (report) => report.status === "Pending Review"
  ).length;

  const activeReports = reports.filter(
    (report) =>
      ["Assigned", "In Progress"].includes(report.status)
  ).length;

  const resolvedReports = reports.filter(
    (report) => report.status === "Resolved"
  ).length;

  // Search and filter reports
  const filteredReports = reports.filter((report) => {

    const search = searchTerm.trim().toLowerCase();

    const matchesSearch = [
      report.id,
      `RPT-${report.id.slice(0, 8)}`,
      report.category,
      report.description,
      report.resident_name,
      report.location_name,
      report.location_address,
      report.authority_name
    ].some((value) =>
      String(value || "").toLowerCase().includes(search)
    );

    const matchesStatus =
      statusFilter === "All" ||
      report.status === statusFilter;

    const matchesPriority =
      priorityFilter === "All" ||
      report.priority === priorityFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPriority
    );
  });

  // Status badge colours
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

  // Priority badge colours
  function getPriorityColour(priority) {
    switch (priority) {
      case "Low":
        return "bg-green-100 text-green-800";

      case "Medium":
        return "bg-yellow-100 text-yellow-800";

      case "High":
        return "bg-orange-100 text-orange-800";

      case "Critical":
        return "bg-red-100 text-red-800";

      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  function formatReportId(id) {
    return `RPT-${id.slice(0, 8).toUpperCase()}`;
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("en-MY");
  }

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
              Infrastructure Report Management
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

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* Page Heading */}
        <div className="flex justify-between items-center gap-3 mb-6">

          <div>
            <h2 className="text-3xl font-bold">
              Infrastructure Reports
            </h2>

            <p className="text-kwift-grey text-sm mt-2">
              Review, classify and assign infrastructure
              reports submitted by residents.
            </p>
          </div>

          <button
            onClick={loadReports}
            disabled={loading}
            className="text-sm font-semibold text-kwift-red disabled:opacity-50"
          >
            Refresh Reports
          </button>

        </div>

        {/* Report Statistics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

          <div className="bg-white border border-kwift-border rounded-xl p-5">

            <p className="text-sm text-kwift-grey">
              Total Reports
            </p>

            <p className="text-3xl font-bold mt-2">
              {totalReports}
            </p>

          </div>

          <div className="bg-white border border-kwift-border rounded-xl p-5">

            <p className="text-sm text-kwift-grey">
              Pending Review
            </p>

            <p className="text-3xl font-bold text-amber-600 mt-2">
              {pendingReports}
            </p>

          </div>

          <div className="bg-white border border-kwift-border rounded-xl p-5">

            <p className="text-sm text-kwift-grey">
              Active Reports
            </p>

            <p className="text-3xl font-bold text-blue-700 mt-2">
              {activeReports}
            </p>

          </div>

          <div className="bg-white border border-kwift-border rounded-xl p-5">

            <p className="text-sm text-kwift-grey">
              Resolved Reports
            </p>

            <p className="text-3xl font-bold text-green-700 mt-2">
              {resolvedReports}
            </p>

          </div>

        </section>

        {/* Search and Filter */}
        <section className="bg-white border border-kwift-border rounded-xl p-5 mb-6">

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">

            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              placeholder="Search reports..."
              className="border border-kwift-border rounded-lg p-3 outline-none focus:border-kwift-yellow"
            />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className="border border-kwift-border rounded-lg p-3 bg-white"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status === "All"
                    ? "All Statuses"
                    : status}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value)
              }
              className="border border-kwift-border rounded-lg p-3 bg-white"
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority === "All"
                    ? "All Priorities"
                    : priority}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("All");
                setPriorityFilter("All");
              }}
              className="border border-kwift-border rounded-lg p-3 font-semibold"
            >
              Reset Filters
            </button>

          </div>

          <p className="text-xs text-kwift-grey mt-4">
            Showing {filteredReports.length} of{" "}
            {reports.length} reports
          </p>

        </section>

        {/* Loading Message */}
        {loading && (
          <div className="bg-white border border-kwift-border rounded-xl p-8 text-center">
            Loading infrastructure reports...
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 text-red-700"
          >
            {error}
          </div>
        )}

        {/* Empty Message */}
        {!loading &&
          !error &&
          filteredReports.length === 0 && (

          <div className="bg-white border border-kwift-border rounded-xl p-8 text-center">

            <p className="text-4xl mb-3">📋</p>

            <h3 className="font-bold">
              No reports found
            </h3>

            <p className="text-sm text-kwift-grey mt-2">
              No reports match your current search or filters.
            </p>

          </div>

        )}

        {/* Report List */}
        {!loading && !error && (

          <section className="space-y-4">

            {filteredReports.map((report) => (

              <article
                key={report.id}
                className="bg-white border border-kwift-border rounded-xl p-5"
              >

                <div className="flex flex-wrap justify-between items-center gap-2 mb-3">

                  <p className="text-xs text-kwift-grey">
                    #{formatReportId(report.id)}
                  </p>

                  <div className="flex gap-2">

                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full ${getStatusColour(report.status)}`}
                    >
                      {report.status}
                    </span>

                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded-full ${getPriorityColour(report.priority)}`}
                    >
                      {report.priority || "Not classified"}
                    </span>

                  </div>

                </div>

                <h3 className="text-xl font-bold">
                  {report.category}
                </h3>

                <p className="text-sm text-kwift-grey mt-2 break-words">
                  {report.description}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">

                  <div>
                    <p className="text-xs text-kwift-grey">
                      Submitted by
                    </p>

                    <p className="text-sm font-semibold">
                      {report.resident_name || "Unknown"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-kwift-grey">
                      Incident Location
                    </p>

                    <p className="text-sm font-semibold">
                      📍 {report.location_name ||
                        "Selected Location"}
                    </p>

                    <p className="text-xs text-kwift-grey mt-1">
                      {report.location_address}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-kwift-grey">
                      Assigned Authority
                    </p>

                    <p className="text-sm font-semibold">
                      {report.authority_name ||
                        "Not assigned"}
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

                <div className="border-t border-kwift-border mt-4 pt-4">

                  <button
                    onClick={() => onViewReport(report.id)}
                    className="bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg"
                  >
                    {report.status === "Pending Review"
                      ? "Review Report →"
                      : "View Report Details →"}
                  </button>

                </div>

              </article>

            ))}

          </section>

        )}

      </main>

    </div>
  );
}

export default AdminInfrastructureReports;