import API_BASE_URL from "../config/api.js";
import { useEffect, useState } from "react";
import AuthorityReportDetails from "./AuthorityReportDetails";

const API_URL = `${API_BASE_URL}/api/authority/infrastructure`;

const STATUS_COLORS = {
  "Pending Review": "bg-amber-100 text-amber-800",
  Verified: "bg-purple-100 text-purple-800",
  Assigned: "bg-blue-100 text-blue-800",
  "In Progress": "bg-orange-100 text-orange-800",
  Resolved: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

const PRIORITY_COLORS = {
  Critical: "bg-red-100 text-red-800",
  High: "bg-orange-100 text-orange-800",
  Medium: "bg-yellow-100 text-yellow-800",
  Low: "bg-green-100 text-green-800",
};

function AuthorityDashboard({ user, onLogout }) {
  const [authorities, setAuthorities] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [selectedReportId, setSelectedReportId] = useState(null);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [profileResponse, reportsResponse] = await Promise.all([
        fetch(`${API_URL}/profile`, {
          credentials: "include",
        }),
        fetch(`${API_URL}/reports`, {
          credentials: "include",
        }),
      ]);

      const profileData = await profileResponse.json();
      const reportsData = await reportsResponse.json();

      if (!profileResponse.ok) {
        throw new Error(profileData.message || "Unable to load profile.");
      }

      if (!reportsResponse.ok) {
        throw new Error(reportsData.message || "Unable to load reports.");
      }

      setAuthorities(profileData.authorities || []);
      setReports(reportsData.reports || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  function formatDate(date) {
    return date
      ? new Date(date).toLocaleString("en-MY")
      : "-";
  }

  function displayId(id) {
    return `RPT-${String(id).slice(0, 8).toUpperCase()}`;
  }

  const statistics = [
    {
      label: "Total Reports",
      value: reports.length,
      color: "text-kwift-black",
    },
    {
      label: "Awaiting Acknowledgement",
      value: reports.filter(
        (r) => r.status === "Assigned" && !r.acknowledged_at
      ).length,
      color: "text-blue-600",
    },
    {
      label: "In Progress",
      value: reports.filter(
        (r) => r.status === "In Progress"
      ).length,
      color: "text-orange-600",
    },
    {
      label: "Resolved",
      value: reports.filter(
        (r) => r.status === "Resolved"
      ).length,
      color: "text-green-600",
    },
  ];

  const filteredReports = reports.filter((report) => {
    const searchText = [
      report.id,
      displayId(report.id),
      report.category,
      report.description,
      report.location_name,
      report.location_address,
      report.authority_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (
      searchText.includes(searchTerm.toLowerCase()) &&
      (statusFilter === "All" || report.status === statusFilter) &&
      (priorityFilter === "All" || report.priority === priorityFilter)
    );
  });

  // Separate active reports from resolved report history
const activeReportList = filteredReports.filter(
  (report) =>
    report.status === "Assigned" ||
    report.status === "In Progress"
);

const resolvedReportList = filteredReports.filter(
  (report) => report.status === "Resolved"
);

const reportSections = [
  {
    title: "Active Reports",
    reports: activeReportList,
    colour: "text-amber-700",
    badgeColour: "bg-amber-100 text-amber-800",
    emptyMessage: "No active reports found.",
  },
  {
    title: "Resolved Reports History",
    reports: resolvedReportList,
    colour: "text-green-700",
    badgeColour: "bg-green-100 text-green-800",
    emptyMessage: "No resolved reports found.",
  },
];

  if (selectedReportId) {
  return (
    <AuthorityReportDetails
      reportId={selectedReportId}
      onBack={() => {
        setSelectedReportId(null);
        loadDashboard();
      }}
    />
  );
}

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Header */}
      <header className="bg-kwift-black text-white px-6 py-5">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">
              KWIFT<span className="text-kwift-yellow">.</span>
            </h1>

            <p className="text-sm text-gray-300">
              Authority Maintenance Dashboard
            </p>
          </div>

          <button
            onClick={onLogout}
            className="bg-kwift-yellow text-black px-5 py-2 rounded-lg font-semibold"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">

        {/* Welcome */}
        <div className="bg-white border border-kwift-border rounded-2xl p-6 mb-6">
          <p className="text-sm font-semibold text-kwift-grey">
            AUTHORITY STAFF
          </p>

          <h2 className="text-2xl font-bold mt-2">
            Welcome, {user.full_name}
          </h2>

          {authorities.map((authority) => (
            <div key={authority.id} className="mt-4">
              <p className="font-semibold">
                {authority.name}
              </p>

              <p className="text-sm text-kwift-grey">
                {authority.area}
              </p>
            </div>
          ))}
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statistics.map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-kwift-border rounded-xl p-5"
            >
              <p className="text-sm text-kwift-grey">
                {stat.label}
              </p>

              <p className={`text-3xl font-bold mt-2 ${stat.color}`}>
                {loading ? "—" : stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Heading */}
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-2xl font-bold">
            Assigned Infrastructure Reports
          </h2>

          <button
            onClick={loadDashboard}
            disabled={loading}
            className="bg-kwift-black text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {/* Search and Filters */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">

          <input
            type="text"
            placeholder="Search reports..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-white border border-kwift-border rounded-lg px-4 py-3"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-kwift-border rounded-lg px-4 py-3"
          >
            <option value="All">All Statuses</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-white border border-kwift-border rounded-lg px-4 py-3"
          >
            <option value="All">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        {loading && (
          <p className="text-kwift-grey py-8 text-center">
            Loading assigned reports...
          </p>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 p-4 rounded-xl mb-5">
            {error}
          </div>
        )}


        {/* Report Cards */}
{!loading && !error && (
  <div className="space-y-10">

    {reportSections.map((section) => (

      <section key={section.title}>

        {/* Section Heading */}
        <div className="border-b border-kwift-border pb-4 mb-5">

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
              {section.reports.length === 1
                ? "report"
                : "reports"}
            </span>

          </div>

        </div>

        {/* Empty Section */}
        {section.reports.length === 0 ? (

          <div className="bg-white border border-kwift-border rounded-xl p-6 text-center">

            <p className="text-sm text-kwift-grey">
              {section.emptyMessage}
            </p>

          </div>

        ) : (

          <div className="grid lg:grid-cols-2 gap-5">

            {section.reports.map((report) => (
              <div
                key={report.id}
                className="bg-white border border-kwift-border rounded-2xl p-6"
              >
                <div className="flex flex-wrap justify-between gap-3">

                  <p className="text-sm font-semibold text-kwift-grey">
                    #{displayId(report.id)}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        STATUS_COLORS[report.status] || "bg-gray-100"
                      }`}
                    >
                      {report.status}
                    </span>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        PRIORITY_COLORS[report.priority] || "bg-gray-100"
                      }`}
                    >
                      {report.priority || "Not classified"}
                    </span>
                  </div>
                </div>

                <h3 className="text-xl font-bold mt-4">
                  {report.category}
                </h3>

                <p className="text-sm text-kwift-grey mt-2 line-clamp-3">
                  {report.description}
                </p>

                <div className="border-t border-kwift-border mt-4 pt-4 space-y-2 text-sm">

                  <p>
                    <strong>Location: </strong>
                    {report.location_name ||
                      report.location_address ||
                      "Coordinates provided"}
                  </p>

                  <p>
                    <strong>Assigned: </strong>
                    {formatDate(report.assigned_at)}
                  </p>

                  <p>
                    <strong>Acknowledgement: </strong>
                    {report.acknowledged_at
                      ? "Acknowledged"
                      : "Awaiting acknowledgement"}
                  </p>

                  {report.repair_notes && (
                    <p>
                      <strong>Latest update: </strong>
                      {report.repair_notes}
                    </p>
                  )}
                </div>

                <button
  onClick={() => setSelectedReportId(report.id)}
  className="mt-5 w-full bg-kwift-yellow text-black font-semibold rounded-lg py-3 hover:brightness-95"
>
  {report.status === "Resolved"
    ? "View Report History →"
    : "View Report Details →"}
</button>

                            </div>

            ))}

          </div>

        )}

      </section>

    ))}

  </div>

)}

      </main>
    </div>
  );
}

export default AuthorityDashboard;