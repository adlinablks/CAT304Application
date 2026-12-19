import AdminFloodPrediction from "./AdminFloodPrediction";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/admin";

function AdminDashboard({
  user,
  onLogout,
  onManageActivities,
  onManageInfrastructure,
  onManageAuthorities
}) {
  const [showFlood, setShowFlood] = useState(false);
  const [registrations, setRegistrations] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedRegistration, setSelectedRegistration] = useState(null);

  // Load all volunteer registrations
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

      // Support both array and object API responses
      const rawRegistrations = Array.isArray(data)
        ? data
        : Array.isArray(data.registrations)
        ? data.registrations
        : [];

      // Convert backend field names into frontend field names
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

  // Load registration statistics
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

      // Backend returns statistics inside data.statistics
      const stats = data.statistics || {};

      // Backend returns popular activities as an array
      const popularActivities = Array.isArray(data.popular_activities)
        ? data.popular_activities
        : [];

      // Find the activity with the most active registrations
      const popularActivity = popularActivities.find(
        (activity) => Number(activity.registration_count) > 0
      );

      // Format data for the frontend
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

  // Approve or reject a registration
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

  // Search and filter
  const filteredRegistrations = registrations.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (item.full_name || "").toLowerCase().includes(search) ||
      (item.email || "").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" ||
      item.status === statusFilter;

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

  // Refresh all dashboard information
  async function refreshDashboard() {
    setLoading(true);

    await Promise.all([
      loadRegistrations(),
      loadStatistics()
    ]);
  }

  if (showFlood) {
  return (
    <AdminFloodPrediction
      onBack={() => setShowFlood(false)}
    />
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
            Volunteer Management Dashboard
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

        {/* Welcome */}
        <div className="mb-8">
          <p className="text-kwift-red font-semibold text-sm uppercase tracking-wider">
            Administration
          </p>

          <h2 className="text-3xl font-bold mt-2">
            Volunteer Applications
          </h2>

          <p className="text-kwift-grey mt-2">
            Review and manage volunteer activity registrations.
          </p>

          {/* Manage Activities Button */}
          <button
            onClick={onManageActivities}
            className="mt-5 bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
          >
            Manage Volunteer Activities →
          </button>
          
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

{/* MODULE 03 - Manage Authorities Button */}
<button
  onClick={onManageAuthorities}
  className="mt-5 ml-3 bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
>
  Manage Authorities →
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
        )}

        {/* Applications */}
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
                        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          item.status === "Pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : item.status === "Approved"
                            ? "bg-green-100 text-green-800"
                            : item.status === "Rejected"
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-700"
                        }`}>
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

      </main>

      {/* Application Details Popup */}
      {selectedRegistration && (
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
                  <p className="text-xs text-kwift-grey">Registration Status</p>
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
