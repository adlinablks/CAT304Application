import API_BASE_URL from "../config/api.js";

import AdminFloodPrediction from "./AdminFloodPrediction";
import { useEffect, useState } from "react";

const API_URL = `${API_BASE_URL}/api/admin`;

function AdminDashboard({
  user,
  onLogout,
  onManageActivities,
  onManageInfrastructure,
  onManageLocations
}) {
  const [showFlood, setShowFlood] = useState(false);
  const [statistics, setStatistics] = useState(null);
  const [message, setMessage] = useState("");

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

      setMessage("");
    } catch (error) {
      console.error("Statistics loading error:", error);
      setMessage("Unable to load registration statistics.");
    }
  }

  // Load dashboard information
  useEffect(() => {
    loadStatistics();
  }, []);

  // Refresh dashboard
  async function refreshDashboard() {
    await loadStatistics();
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
  KWIFT Administration Dashboard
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
            Admin Dashboard
          </h2>

          <p className="text-kwift-grey mt-2">
            Manage KWIFT modules and monitor volunteer registrations.
          </p>

          {/* Module Navigation */}
          <div className="flex flex-wrap gap-3 mt-5">

            <button
              onClick={onManageActivities}
              className="bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
            >
              Manage Volunteer Activities →
            </button>

            <button
              onClick={() => setShowFlood(true)}
              className="bg-kwift-black text-white px-6 py-3 rounded-lg font-semibold hover:opacity-80"
            >
              Manage Flood Prediction →
            </button>

            <button
              onClick={onManageInfrastructure}
              className="bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
            >
              Manage Infrastructure Reports →
            </button>

            <button
  onClick={onManageLocations}
  className="bg-kwift-black text-white px-6 py-3 rounded-lg font-semibold hover:opacity-80"
>
  Manage Authority Locations →
</button>

          </div>
        </div>

        {/* Registration Statistics */}
        <section className="mb-10">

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

          {message && (
            <div className="bg-white border border-kwift-border rounded-lg p-4 mb-5 text-sm">
              {message}
            </div>
          )}

          {statistics ? (
            <>
              {/* Statistics Cards */}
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

        </section>

      </main>
    </div>
  );
}

export default AdminDashboard;
