import AdminFloodPrediction from "./AdminFloodPrediction";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/admin";

<<<<<<< HEAD
function AdminDashboard({ user, onLogout, onManageActivities }) {
  const [activeModule, setActiveModule] = useState("overview");

=======
function AdminDashboard({
  user,
  onLogout,
  onManageActivities,
  onManageInfrastructure
}) {
  const [showFlood, setShowFlood] = useState(false);
>>>>>>> d1f8a610a667c7a29e92b77a978766d27a966295
  const [registrations, setRegistrations] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedRegistration, setSelectedRegistration] = useState(null);

  // Load volunteer registrations
  async function loadRegistrations() {
    try {
      const response = await fetch(`${API_URL}/registrations`, {
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to load registrations.");
        return;
      }

      const rawRegistrations = Array.isArray(data)
        ? data
        : Array.isArray(data.registrations)
        ? data.registrations
        : [];

      const formattedRegistrations = rawRegistrations.map((item) => ({
        ...item,
        id: item.registration_id ?? item.id,
        title: item.activity_title ?? item.title
      }));

      setRegistrations(formattedRegistrations);

      if (selectedRegistration) {
        const updatedItem = formattedRegistrations.find(
          (item) => item.id === selectedRegistration.id
        );

        setSelectedRegistration(updatedItem || null);
      }
    } catch (error) {
      console.error("Registration loading error:", error);
      setMessage("Unable to connect to the backend.");
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }

  // Load volunteer statistics
  async function loadStatistics() {
    try {
      const response = await fetch(`${API_URL}/statistics`, {
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to load statistics.");
        return;
      }

      const stats = data.statistics || {};

      const popularActivities = Array.isArray(data.popular_activities)
        ? data.popular_activities
        : [];

      const popularActivity = popularActivities.find(
        (activity) => Number(activity.registration_count) > 0
      );

      setStatistics({
        total_registrations: Number(stats.total_registrations) || 0,
        total_volunteers: Number(stats.total_volunteers) || 0,
        pending: Number(stats.pending) || 0,
        approved: Number(stats.approved) || 0,
        rejected: Number(stats.rejected) || 0,
        cancelled: Number(stats.cancelled) || 0,

        popular_activity: popularActivity
          ? {
              title: popularActivity.title,
              total: Number(popularActivity.registration_count) || 0
            }
          : null
      });
    } catch (error) {
      console.error("Statistics loading error:", error);
      setMessage("Unable to load registration statistics.");
    }
  }

  // Load dashboard data
  useEffect(() => {
    loadRegistrations();
    loadStatistics();
  }, []);

  // Approve or reject volunteer registration
  async function updateStatus(registrationId, status) {
    try {
      const response = await fetch(
        `${API_URL}/registrations/${registrationId}/status`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      setMessage(data.message || "Registration status updated.");

      if (response.ok) {
        await Promise.all([
          loadRegistrations(),
          loadStatistics()
        ]);
      }
    } catch (error) {
      console.error("Status update error:", error);
      setMessage("Unable to update registration.");
    }
  }

  // Search and filter registrations
  const filteredRegistrations = registrations.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (item.full_name || "").toLowerCase().includes(search) ||
      (item.email || "").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Format registration date
  function formatDate(dateValue) {
    if (!dateValue) return "Not available";

    const date = new Date(dateValue.replace(" ", "T"));

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleString();
  }

  // Refresh dashboard
  async function refreshDashboard() {
    setLoading(true);

    await Promise.all([
      loadRegistrations(),
      loadStatistics()
    ]);
  }

  // Main dashboard modules
  const modules = [
    {
      id: "flood",
      number: "01",
      title: "Flood Monitoring",
      description:
        "Monitor flood predictions, rainfall information and early warnings.",
      icon: "🌧️",
      button: "Manage Flood Monitoring",
      color: "bg-blue-50",
      textColor: "text-blue-800"
    },
    {
      id: "infrastructure",
      number: "02",
      title: "Infrastructure Maintenance",
      description:
        "Review and manage reports about damaged infrastructure and water issues.",
      icon: "🔧",
      button: "Manage Infrastructure",
      color: "bg-orange-50",
      textColor: "text-orange-800"
    },
    {
      id: "centres",
      number: "03",
      title: "Clean Water Centres",
      description:
        "Manage clean water centre information, locations and availability.",
      icon: "💧",
      button: "Manage Water Centres",
      color: "bg-cyan-50",
      textColor: "text-cyan-800"
    },
    {
      id: "volunteers",
      number: "04",
      title: "Volunteer Registration",
      description:
        "Review volunteer applications and manage volunteer activities.",
      icon: "🤝",
      button: "Manage Volunteers",
      color: "bg-yellow-50",
      textColor: "text-yellow-800"
    }
  ];

  // Reusable page header
  function PageHeading({ title, description }) {
    return (
      <div className="mb-8">
        <p className="text-kwift-red font-semibold text-sm uppercase tracking-wider">
          Administration
        </p>

        <h2 className="text-3xl font-bold mt-2">
          {title}
        </h2>

        <p className="text-kwift-grey mt-2">
          {description}
        </p>
      </div>
    );
  }

  // Reusable statistic card
  function StatCard({ title, value, color = "text-kwift-black" }) {
    return (
      <div className="bg-white border border-kwift-border rounded-xl p-6">
        <p className="text-kwift-grey text-sm">
          {title}
        </p>

        <h3 className={`text-3xl font-bold mt-2 ${color}`}>
          {value}
        </h3>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Header */}
      <header className="bg-kwift-black text-white px-8 py-5 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">
            KWIFT <span className="text-kwift-yellow">ADMIN</span>
          </h1>

          <p className="text-sm text-gray-300">
            Administration Dashboard
          </p>
        </div>

        <div className="flex items-center gap-5">
          <span className="text-sm">
            {user?.full_name || "Admin"}
          </span>

          <button
            onClick={onLogout}
            className="bg-kwift-red px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* Back to Overview */}
        {activeModule !== "overview" && (
          <button
            onClick={() => setActiveModule("overview")}
            className="mb-6 text-sm font-semibold text-kwift-red hover:underline"
          >
            ← Back to Admin Overview
          </button>
<<<<<<< HEAD
=======
          
{/* Manage Flood Prediction Button */}
<button
  onClick={() => setShowFlood(true)}
  className="mt-5 ml-3 bg-kwift-black text-white px-6 py-3 rounded-lg font-semibold hover:opacity-80"
>
  Manage Flood Prediction →
</button>

{/* Manage Infrastructure Reports Button */}
<button
  onClick={onManageInfrastructure}
  className="mt-5 ml-3 bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
>
  Manage Infrastructure Reports →
</button>

        </div>

        {/* Registration Statistics */}
        <div className="mb-10">

          <div className="flex justify-between items-center mb-5">
            <h3 className="text-xl font-bold">
              Registration Statistics
            </h3>

            <button
              onClick={refreshDashboard}
              className="text-sm font-semibold text-kwift-red hover:underline"
            >
              Refresh Dashboard
            </button>
          </div>

          {statistics ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-kwift-grey text-sm">
                    Total Registrations
                  </p>
                  <h3 className="text-3xl font-bold mt-2">
                    {statistics.total_registrations}
                  </h3>
                </div>

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-kwift-grey text-sm">
                    Total Volunteers
                  </p>
                  <h3 className="text-3xl font-bold mt-2 text-kwift-yellow">
                    {statistics.total_volunteers}
                  </h3>
                </div>

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-kwift-grey text-sm">
                    Approved Applications
                  </p>
                  <h3 className="text-3xl font-bold mt-2 text-green-700">
                    {statistics.approved}
                  </h3>
                </div>

                <div className="bg-white border border-kwift-border rounded-xl p-6">
                  <p className="text-kwift-grey text-sm">
                    Pending Applications
                  </p>
                  <h3 className="text-3xl font-bold mt-2 text-kwift-red">
                    {statistics.pending}
                  </h3>
                </div>

              </div>

              {/* Status Breakdown */}
              <div className="bg-white border border-kwift-border rounded-xl p-6 mt-5">

                <h4 className="font-bold mb-5">
                  Application Status Breakdown
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">

                  <div>
                    <p className="text-sm text-kwift-grey">
                      Pending
                    </p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {statistics.pending}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-kwift-grey">
                      Rejected
                    </p>
                    <p className="text-2xl font-bold text-kwift-red">
                      {statistics.rejected}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-kwift-grey">
                      Cancelled
                    </p>
                    <p className="text-2xl font-bold text-kwift-grey">
                      {statistics.cancelled}
                    </p>
                  </div>

                </div>

              </div>

              {/* Popular Activity */}
              <div className="bg-white border border-kwift-border rounded-xl p-6 mt-5">

                <p className="text-sm text-kwift-grey">
                  Most Popular Volunteer Activity
                </p>

                {statistics.popular_activity ? (
                  <>
                    <h4 className="text-xl font-bold mt-2">
                      {statistics.popular_activity.title}
                    </h4>

                    <p className="text-sm text-kwift-grey mt-1">
                      {statistics.popular_activity.total} active registrations
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-kwift-grey">
                    No active registrations yet.
                  </p>
                )}

              </div>
            </>
          ) : (
            <p className="text-kwift-grey">
              Loading statistics...
            </p>
          )}

        </div>

        {/* Message */}
        {message && (
          <div className="bg-white border border-kwift-border rounded-lg p-4 mb-6 text-sm">
            {message}
          </div>
>>>>>>> d1f8a610a667c7a29e92b77a978766d27a966295
        )}

        {/* ===================================== */}
        {/* FLOOD MONITORING */}
        {/* ===================================== */}

        {activeModule === "flood" && (
          <AdminFloodPrediction
            onBack={() => setActiveModule("overview")}
          />
        )}

        {/* ===================================== */}
        {/* ADMIN OVERVIEW */}
        {/* ===================================== */}

        {activeModule === "overview" && (
          <>
            <PageHeading
              title="Admin Overview"
              description="Manage all KWIFT application modules from one place."
            />

            {/* Overall Statistics */}
            <div className="mb-10">
              <h3 className="text-xl font-bold mb-5">
                Volunteer Overview
              </h3>

              {statistics ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  <StatCard
                    title="Total Registrations"
                    value={statistics.total_registrations}
                  />

                  <StatCard
                    title="Total Volunteers"
                    value={statistics.total_volunteers}
                    color="text-kwift-yellow"
                  />

                  <StatCard
                    title="Approved Applications"
                    value={statistics.approved}
                    color="text-green-700"
                  />

                  <StatCard
                    title="Pending Applications"
                    value={statistics.pending}
                    color="text-kwift-red"
                  />
                </div>
              ) : (
                <p className="text-kwift-grey">
                  Loading statistics...
                </p>
              )}
            </div>

            {/* Main Modules */}
            <div>
              <div className="mb-5">
                <h3 className="text-xl font-bold">
                  System Modules
                </h3>

                <p className="text-sm text-kwift-grey mt-1">
                  Select a module to view and manage its information.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {modules.map((module) => (
                  <div
                    key={module.id}
                    className="bg-white border border-kwift-border rounded-2xl p-7 hover:shadow-lg transition"
                  >
                    <div className="flex justify-between items-start">
                      <div
                        className={`w-14 h-14 rounded-xl flex items-center justify-center text-3xl ${module.color}`}
                      >
                        {module.icon}
                      </div>

                      <span className="text-sm font-bold text-kwift-grey">
                        MODULE {module.number}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold mt-5">
                      {module.title}
                    </h3>

                    <p className="text-sm text-kwift-grey mt-2 min-h-12">
                      {module.description}
                    </p>

                    <button
                      onClick={() => {
                        if (module.id === "volunteers") {
                          setMessage("");
                        }

                        setActiveModule(module.id);
                      }}
                      className="mt-6 w-full bg-kwift-black text-white py-3 rounded-lg font-semibold hover:opacity-90"
                    >
                      {module.button} →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ===================================== */}
        {/* INFRASTRUCTURE MAINTENANCE */}
        {/* ===================================== */}

        {activeModule === "infrastructure" && (
          <>
            <PageHeading
              title="Infrastructure Maintenance"
              description="Review and manage infrastructure maintenance reports submitted by residents."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
              <StatCard title="Total Reports" value="--" />
              <StatCard title="Pending Reports" value="--" />
              <StatCard title="Resolved Reports" value="--" />
            </div>

            <div className="bg-white border border-kwift-border rounded-xl p-8">
              <div className="text-4xl mb-4">🔧</div>

              <h3 className="text-xl font-bold">
                Infrastructure Reports
              </h3>

              <p className="text-sm text-kwift-grey mt-2">
                This section will display maintenance reports submitted by residents.
                Admins will be able to review reports, check their locations,
                assign the relevant authorities and update report statuses.
              </p>

              <div className="mt-6 bg-orange-50 border border-orange-100 rounded-lg p-4">
                <p className="text-sm text-orange-800 font-semibold">
                  Management interface to be connected
                </p>

                <p className="text-sm text-orange-700 mt-1">
                  The report management functions will be added when the
                  infrastructure report API is ready.
                </p>
              </div>
            </div>
          </>
        )}

        {/* ===================================== */}
        {/* CLEAN WATER CENTRES */}
        {/* ===================================== */}

        {activeModule === "centres" && (
          <>
            <PageHeading
              title="Clean Water Centres"
              description="Manage the information and locations of clean water distribution centres."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
              <StatCard title="Total Centres" value="--" />
              <StatCard title="Available Centres" value="--" />
              <StatCard title="Unavailable Centres" value="--" />
            </div>

            <div className="bg-white border border-kwift-border rounded-xl p-8">
              <div className="text-4xl mb-4">💧</div>

              <h3 className="text-xl font-bold">
                Water Centre Management
              </h3>

              <p className="text-sm text-kwift-grey mt-2">
                This section will allow admins to add, edit and delete
                clean water centre information, including centre names,
                addresses, contact details and operating availability.
              </p>

              <div className="mt-6 bg-cyan-50 border border-cyan-100 rounded-lg p-4">
                <p className="text-sm text-cyan-800 font-semibold">
                  Management interface to be connected
                </p>

                <p className="text-sm text-cyan-700 mt-1">
                  The centre management functions will be added when the
                  clean water centre API is ready.
                </p>
              </div>
            </div>
          </>
        )}

        {/* ===================================== */}
        {/* VOLUNTEER REGISTRATION */}
        {/* ===================================== */}

        {activeModule === "volunteers" && (
          <>
            <PageHeading
              title="Volunteer Registration"
              description="Review and manage volunteer activity registrations."
            />

            {/* Volunteer Management Buttons */}
            <div className="flex flex-wrap gap-3 mb-8">
              <button
                onClick={onManageActivities}
                className="bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
              >
                Manage Volunteer Activities →
              </button>

              <button
                onClick={refreshDashboard}
                className="bg-kwift-black text-white px-6 py-3 rounded-lg font-semibold hover:opacity-80"
              >
                Refresh Dashboard
              </button>
            </div>

            {/* Registration Statistics */}
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-5">
                Registration Statistics
              </h3>

              {statistics ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <StatCard
                      title="Total Registrations"
                      value={statistics.total_registrations}
                    />

                    <StatCard
                      title="Total Volunteers"
                      value={statistics.total_volunteers}
                      color="text-kwift-yellow"
                    />

                    <StatCard
                      title="Approved Applications"
                      value={statistics.approved}
                      color="text-green-700"
                    />

                    <StatCard
                      title="Pending Applications"
                      value={statistics.pending}
                      color="text-kwift-red"
                    />
                  </div>

                  {/* Status Breakdown */}
                  <div className="bg-white border border-kwift-border rounded-xl p-6 mt-5">
                    <h4 className="font-bold mb-5">
                      Application Status Breakdown
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div>
                        <p className="text-sm text-kwift-grey">
                          Pending
                        </p>
                        <p className="text-2xl font-bold text-yellow-600">
                          {statistics.pending}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-kwift-grey">
                          Rejected
                        </p>
                        <p className="text-2xl font-bold text-kwift-red">
                          {statistics.rejected}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-kwift-grey">
                          Cancelled
                        </p>
                        <p className="text-2xl font-bold text-kwift-grey">
                          {statistics.cancelled}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Popular Activity */}
                  <div className="bg-white border border-kwift-border rounded-xl p-6 mt-5">
                    <p className="text-sm text-kwift-grey">
                      Most Popular Volunteer Activity
                    </p>

                    {statistics.popular_activity ? (
                      <>
                        <h4 className="text-xl font-bold mt-2">
                          {statistics.popular_activity.title}
                        </h4>

                        <p className="text-sm text-kwift-grey mt-1">
                          {statistics.popular_activity.total} active registrations
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-kwift-grey">
                        No active registrations yet.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-kwift-grey">
                  Loading statistics...
                </p>
              )}
            </div>

            {/* Message */}
            {message && (
              <div className="bg-white border border-kwift-border rounded-lg p-4 mb-6 text-sm">
                {message}
              </div>
            )}

            {/* All Registrations */}
            <div className="bg-white border border-kwift-border rounded-xl overflow-hidden">
              <div className="p-6 border-b border-kwift-border">
                <h3 className="text-xl font-bold">
                  All Registrations
                </h3>

                {/* Search and Filter */}
                <div className="flex flex-col md:flex-row gap-4 mt-5">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search volunteer name or email..."
                    className="flex-1 border border-kwift-border rounded-lg px-4 py-3 outline-none focus:border-kwift-yellow"
                  />

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="border border-kwift-border rounded-lg px-4 py-3 bg-white outline-none focus:border-kwift-yellow"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  <button
                    onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("All");
                    }}
                    className="border border-kwift-border px-5 py-3 rounded-lg text-sm font-semibold hover:bg-kwift-cream"
                  >
                    Reset
                  </button>
                </div>

                <p className="text-xs text-kwift-grey mt-3">
                  Showing {filteredRegistrations.length} of {registrations.length} registrations
                </p>
              </div>

              {/* Registration Table */}
              {loading ? (
                <p className="p-8 text-center text-kwift-grey">
                  Loading registrations...
                </p>
              ) : filteredRegistrations.length === 0 ? (
                <p className="p-8 text-center text-kwift-grey">
                  No matching registrations found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-kwift-cream text-sm">
                      <tr>
                        <th className="p-4">Volunteer</th>
                        <th className="p-4">Activity</th>
                        <th className="p-4">Location</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRegistrations.map((item) => (
                        <tr
                          key={item.id}
                          className="border-t border-kwift-border"
                        >
                          <td className="p-4">
                            <p className="font-semibold">
                              {item.full_name || "Unknown"}
                            </p>

                            <p className="text-xs text-kwift-grey">
                              {item.email || "No email"}
                            </p>

                            <p className="text-xs text-kwift-grey">
                              {item.phone || "No phone"}
                            </p>
                          </td>

                          <td className="p-4">
                            <p className="font-semibold">
                              {item.title || "Unknown activity"}
                            </p>

                            <p className="text-xs text-kwift-grey">
                              {item.category || "Not specified"}
                            </p>
                          </td>

                          <td className="p-4 text-sm">
                            {item.location || "Not specified"}
                          </td>

                          <td className="p-4">
                            <span
                              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                                item.status === "Pending"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : item.status === "Approved"
                                  ? "bg-green-100 text-green-800"
                                  : item.status === "Rejected"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {item.status || "Unknown"}
                            </span>
                          </td>

                          <td className="p-4">
                            <div className="flex flex-col gap-2 items-start">
                              <button
                                onClick={() => setSelectedRegistration(item)}
                                className="text-kwift-black underline text-xs font-semibold"
                              >
                                View Details
                              </button>

                              {item.status === "Pending" ? (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => updateStatus(item.id, "Approved")}
                                    className="bg-green-700 text-white px-3 py-2 rounded-lg text-xs hover:opacity-90"
                                  >
                                    Approve
                                  </button>

                                  <button
                                    onClick={() => updateStatus(item.id, "Rejected")}
                                    className="bg-kwift-red text-white px-3 py-2 rounded-lg text-xs hover:opacity-90"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-kwift-grey">
                                  Reviewed
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

      </main>

      {/* ===================================== */}
      {/* VOLUNTEER APPLICATION DETAILS POPUP */}
      {/* ===================================== */}

      {selectedRegistration && activeModule === "volunteers" && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedRegistration(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-kwift-red font-semibold text-xs uppercase tracking-wider">
                  Application Details
                </p>

                <h3 className="text-2xl font-bold mt-1">
                  Volunteer Information
                </h3>
              </div>

              <button
                onClick={() => setSelectedRegistration(null)}
                className="text-2xl text-kwift-grey hover:text-black"
              >
                &times;
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs text-kwift-grey">Volunteer Name</p>
                <p className="font-semibold">
                  {selectedRegistration.full_name || "Not available"}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-kwift-grey">Email</p>
                  <p className="font-medium break-all">
                    {selectedRegistration.email || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-kwift-grey">Phone</p>
                  <p className="font-medium">
                    {selectedRegistration.phone || "Not available"}
                  </p>
                </div>
              </div>

              <hr className="border-kwift-border" />

              <div>
                <p className="text-xs text-kwift-grey">Activity</p>
                <p className="font-semibold">
                  {selectedRegistration.title || "Not available"}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-kwift-grey">Category</p>
                  <p className="font-medium">
                    {selectedRegistration.category || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-kwift-grey">Location</p>
                  <p className="font-medium">
                    {selectedRegistration.location || "Not available"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-kwift-grey">Activity Date</p>
                <p className="font-medium">
                  {selectedRegistration.date || "Not available"}
                </p>
              </div>

              <hr className="border-kwift-border" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-kwift-grey">
                    Registration Status
                  </p>
                  <p className="font-semibold">
                    {selectedRegistration.status || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-kwift-grey">Submitted At</p>
                  <p className="font-medium text-sm">
                    {formatDate(selectedRegistration.registered_at)}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedRegistration(null)}
              className="w-full bg-kwift-black text-white py-3 rounded-lg mt-7 font-semibold hover:opacity-90"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminDashboard;