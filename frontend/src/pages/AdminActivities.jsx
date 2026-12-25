
import API_BASE_URL from "../config/api.js";

import { useEffect, useState } from "react";

const API_URL = `${API_BASE_URL}/api/admin`;

const emptyForm = {
  title: "",
  location: "",
  date: "",
  description: "",
  category: "",
  capacity: 50
};

// Convert backend responses into a consistent array.
function normalizeActivities(data) {
  let activityList = [];

  if (Array.isArray(data)) {
    activityList = data;
  } else if (Array.isArray(data?.activities)) {
    activityList = data.activities;
  } else if (Array.isArray(data?.data)) {
    activityList = data.data;
  }

  return activityList.map((activity) => ({
    id: activity.id ?? activity.activity_id,
    title: activity.title ?? activity.activity_title ?? "",
    location: activity.location ?? "",
    date: activity.date ?? "",
    description: activity.description ?? "",
    category: activity.category ?? "",
    capacity: activity.capacity ?? 50
  }));
}

function AdminActivities({ onBack }) {
  const [activities, setActivities] = useState([]);
  const [registrations, setRegistrations] = useState([]);

  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingRegistrations, setLoadingRegistrations] = useState(true);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Registration search and filter.
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Registration details popup.
  const [selectedRegistration, setSelectedRegistration] = useState(null);

  // Attendance popup.
  const [selectedAttendanceActivity, setSelectedAttendanceActivity] =
    useState(null);

  // Application review popup.
  const [selectedReviewActivity, setSelectedReviewActivity] = useState(null);
  const [selectedApplicationIds, setSelectedApplicationIds] = useState([]);
  const [processingApplications, setProcessingApplications] = useState(false);

  // Load activities.
  async function loadActivities() {
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/activities`, {
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load activities.");
      }

      const validResponse =
        Array.isArray(data) ||
        Array.isArray(data?.activities) ||
        Array.isArray(data?.data);

      if (!validResponse) {
        console.error("Unexpected activities API response:", data);
        throw new Error("Unexpected response format from the server.");
      }

      setActivities(normalizeActivities(data));
      setMessage("");
    } catch (error) {
      console.error("Failed to load activities:", error);
      setMessage(error.message || "Unable to load activities.");
      setMessageType("error");
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }

  // Load all volunteer registrations.
  async function loadRegistrations() {
    setLoadingRegistrations(true);

    try {
      const response = await fetch(`${API_URL}/registrations`, {
        credentials: "include"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load registrations.");
      }

      const rawRegistrations = Array.isArray(data)
        ? data
        : Array.isArray(data.registrations)
        ? data.registrations
        : [];

      const formattedRegistrations = rawRegistrations.map((item) => ({
        ...item,
        id: item.registration_id ?? item.id,
        activity_id: item.activity_id ?? item.activityId,
        title: item.activity_title ?? item.title,
        attendance_status: item.attendance_status || "Not Marked"
      }));

      setRegistrations(formattedRegistrations);

      // Keep the registration details popup updated.
      setSelectedRegistration((previous) => {
        if (!previous) return null;

        const updatedItem = formattedRegistrations.find(
          (item) => String(item.id) === String(previous.id)
        );

        return updatedItem || null;
      });
    } catch (error) {
      console.error("Registration loading error:", error);
      setRegistrations([]);
      setMessage(error.message || "Unable to load registrations.");
      setMessageType("error");
    } finally {
      setLoadingRegistrations(false);
    }
  }

  // Load data when the page opens.
  useEffect(() => {
    loadActivities();
    loadRegistrations();
  }, []);

  // Open Add Activity popup.
  function handleAdd() {
    setFormData({ ...emptyForm });
    setEditingId(null);
    setShowForm(true);
    setMessage("");
  }

  // Open Edit Activity popup.
  function handleEdit(activity) {
    setFormData({
      title: activity.title,
      location: activity.location,
      date: activity.date,
      description: activity.description,
      category: activity.category,
      capacity: activity.capacity ?? 50
    });

    setEditingId(activity.id);
    setShowForm(true);
    setMessage("");
  }

  // Close activity form.
  function handleCancel() {
    setShowForm(false);
    setFormData({ ...emptyForm });
    setEditingId(null);
  }

  // Handle form input.
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  // Create or update activity.
  async function handleSubmit(event) {
    event.preventDefault();

    const capacity = Number(formData.capacity);

    if (!Number.isInteger(capacity) || capacity < 1) {
      setMessage("Capacity must be a whole number of at least 1.");
      setMessageType("error");
      return;
    }

    const url = editingId
      ? `${API_URL}/activities/${editingId}`
      : `${API_URL}/activities`;

    try {
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...formData,
          capacity
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Something went wrong.");
        setMessageType("error");
        return;
      }

      handleCancel();
      setMessage(data.message || "Activity saved successfully.");
      setMessageType("success");

      await loadActivities();
    } catch (error) {
      console.error("Failed to save activity:", error);
      setMessage("Unable to save activity. Please try again.");
      setMessageType("error");
    }
  }

  // Delete activity.
  async function handleDelete(activityId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this activity?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/activities/${activityId}`,
        {
          method: "DELETE",
          credentials: "include"
        }
      );

      const data = await response.json();

      setMessage(
        data.message ||
          (response.ok
            ? "Activity deleted successfully."
            : "Failed to delete activity.")
      );

      setMessageType(response.ok ? "success" : "error");

      if (response.ok) {
        await loadActivities();
        await loadRegistrations();
      }
    } catch (error) {
      console.error("Failed to delete activity:", error);
      setMessage("Unable to delete activity.");
      setMessageType("error");
    }
  }

  // Approve or reject one registration.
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
      setMessageType(response.ok ? "success" : "error");

      if (response.ok) {
        await loadRegistrations();
      }
    } catch (error) {
      console.error("Status update error:", error);
      setMessage("Unable to update registration.");
      setMessageType("error");
    }
  }

  // Open the application review popup.
  function handleReviewApplications(activity) {
    setSelectedReviewActivity(activity);
    setSelectedApplicationIds([]);
    setMessage("");
  }

  // Get pending applications for the selected activity.
  const pendingApplications = selectedReviewActivity
    ? registrations.filter(
        (item) =>
          String(item.activity_id) === String(selectedReviewActivity.id) &&
          item.status === "Pending"
      )
    : [];

  // Count pending applications for an activity.
  function getPendingCount(activityId) {
    return registrations.filter(
      (item) =>
        String(item.activity_id) === String(activityId) &&
        item.status === "Pending"
    ).length;
  }

  // Select or deselect one application.
  function toggleApplicationSelection(registrationId) {
    setSelectedApplicationIds((previous) => {
      const alreadySelected = previous.some(
        (id) => String(id) === String(registrationId)
      );

      if (alreadySelected) {
        return previous.filter(
          (id) => String(id) !== String(registrationId)
        );
      }

      return [...previous, registrationId];
    });
  }

  // Select or deselect all pending applications.
  function toggleSelectAllApplications() {
    const allSelected =
      pendingApplications.length > 0 &&
      pendingApplications.every((item) =>
        selectedApplicationIds.some(
          (id) => String(id) === String(item.id)
        )
      );

    if (allSelected) {
      setSelectedApplicationIds([]);
    } else {
      setSelectedApplicationIds(
        pendingApplications.map((item) => item.id)
      );
    }
  }

  // Approve or reject selected applications.
  async function processSelectedApplications(status) {
    if (selectedApplicationIds.length === 0) {
      setMessage("Please select at least one application.");
      setMessageType("error");
      return;
    }

    const action = status === "Approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${selectedApplicationIds.length} selected application(s)?`
    );

    if (!confirmed) return;

    setProcessingApplications(true);
    setMessage("");

    let successCount = 0;
    let failedCount = 0;

    try {
      for (const registrationId of selectedApplicationIds) {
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

          if (!response.ok) {
            failedCount++;
            continue;
          }

          successCount++;
        } catch (error) {
          console.error(
            `Failed to update registration ${registrationId}:`,
            error
          );

          failedCount++;
        }
      }

      await loadRegistrations();

      if (failedCount === 0) {
        setMessage(
          `${successCount} application(s) successfully ${
            action === "approve" ? "approved" : "rejected"
          }.`
        );
        setMessageType("success");

        setSelectedReviewActivity(null);
        setSelectedApplicationIds([]);
      } else {
        setMessage(
          `${successCount} application(s) processed successfully. ${failedCount} application(s) could not be updated.`
        );
        setMessageType("error");

        setSelectedApplicationIds([]);
      }
    } catch (error) {
      console.error("Bulk application update error:", error);
      setMessage("Unable to process the selected applications.");
      setMessageType("error");
    } finally {
      setProcessingApplications(false);
    }
  }

  // Get approved volunteers for the selected activity.
  const attendanceRegistrations = selectedAttendanceActivity
    ? registrations.filter(
        (item) =>
          String(item.activity_id) ===
            String(selectedAttendanceActivity.id) &&
          item.status === "Approved"
      )
    : [];

  // Attendance statistics for an activity.
  function getAttendanceCount(activityId) {
    const approved = registrations.filter(
      (item) =>
        String(item.activity_id) === String(activityId) &&
        item.status === "Approved"
    );

    const present = approved.filter(
      (item) => item.attendance_status === "Present"
    ).length;

    return {
      total: approved.length,
      present
    };
  }

  // Mark volunteer attendance.
  async function updateAttendance(registrationId, attendanceStatus) {
    try {
      const response = await fetch(
        `${API_URL}/registrations/${registrationId}/attendance`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            attendance_status: attendanceStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to update attendance.");
        setMessageType("error");
        return;
      }

      setMessage(data.message || "Attendance updated successfully.");
      setMessageType("success");

      await loadRegistrations();
    } catch (error) {
      console.error("Attendance update error:", error);
      setMessage("Unable to update attendance.");
      setMessageType("error");
    }
  }

  // Search and filter registrations.
  const filteredRegistrations = registrations.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (item.full_name || "").toLowerCase().includes(search) ||
      (item.email || "").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Format registration date.
  function formatDate(dateValue) {
    if (!dateValue) return "Not available";

    const date = new Date(String(dateValue).replace(" ", "T"));

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleString();
  }

  // Refresh page data.
  async function refreshData() {
    await Promise.all([
      loadActivities(),
      loadRegistrations()
    ]);
  }

  return (
    <div className="min-h-screen bg-kwift-cream">
      {/* Header */}
      <header className="bg-kwift-black text-white px-8 py-5">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">KWIFT</h1>
            <p className="text-sm text-gray-300">
              Admin Volunteer Management
            </p>
          </div>

          <button
            onClick={onBack}
            className="bg-kwift-yellow text-kwift-black px-5 py-2 rounded-lg font-semibold"
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold">
              Manage Volunteer Activities
            </h2>

            <p className="text-kwift-grey mt-2">
              Create activities and manage volunteer registrations.
            </p>
          </div>

          <button
            onClick={handleAdd}
            className="bg-kwift-yellow text-kwift-black px-6 py-3 rounded-lg font-semibold hover:brightness-95"
          >
            + Add New Activity
          </button>
        </div>

        {/* Message */}
        {message && (
          <div
            className={`rounded-lg p-4 mb-6 ${
              messageType === "success"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            {message}
          </div>
        )}

        {/* Activity Management */}
        <section className="mb-12">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-xl font-bold">
              Volunteer Activities
            </h3>
          </div>

          {loading ? (
            <p className="text-center text-kwift-grey p-8">
              Loading activities...
            </p>
          ) : activities.length === 0 ? (
            <div className="bg-white border border-kwift-border rounded-xl p-8 text-center">
              <p className="text-kwift-grey">
                No activities have been created yet.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activities.map((activity) => {
                const attendanceCount = getAttendanceCount(activity.id);
                const pendingCount = getPendingCount(activity.id);

                return (
                  <div
                    key={activity.id}
                    className="bg-white border border-kwift-border rounded-xl p-6"
                  >
                    <span className="text-sm text-kwift-red font-semibold">
                      {activity.category}
                    </span>

                    <h3 className="text-lg font-bold mt-3">
                      {activity.title}
                    </h3>

                    <p className="text-sm text-kwift-grey mt-3">
                      {activity.description}
                    </p>

                    <div className="text-sm mt-5 space-y-2">
                      <p>📍 {activity.location}</p>
                      <p>📅 {activity.date}</p>
                      <p>
                        👥 Maximum Volunteers: {activity.capacity}
                      </p>
                    </div>

                    {/* Application Review Section */}
                    <div className="mt-5 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex justify-between items-center gap-2">
                        <p className="text-sm font-semibold">
                          Applications
                        </p>

                        <span className="bg-yellow-200 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">
                          {pendingCount} Pending
                        </span>
                      </div>

                      <p className="text-xs text-kwift-grey mt-2">
                        Review and approve volunteer applications.
                      </p>

                      <button
                        onClick={() => handleReviewApplications(activity)}
                        className="w-full mt-3 bg-kwift-yellow text-kwift-black py-2 rounded-lg text-sm font-semibold hover:brightness-95"
                      >
                        Review Applications
                      </button>
                    </div>

                    {/* Attendance Section */}
                    <div className="mt-4 p-4 bg-kwift-cream rounded-lg">
                      <p className="text-sm font-semibold">
                        Attendance
                      </p>

                      <p className="text-xs text-kwift-grey mt-1">
                        {attendanceCount.present} of {attendanceCount.total} volunteers present
                      </p>

                      <button
                        onClick={() =>
                          setSelectedAttendanceActivity(activity)
                        }
                        className="w-full mt-3 bg-kwift-black text-white py-2 rounded-lg text-sm font-semibold hover:opacity-90"
                      >
                        Manage Attendance
                      </button>
                    </div>

                    {/* Edit and Delete */}
                    <div className="flex gap-3 mt-5">
                      <button
                        onClick={() => handleEdit(activity)}
                        className="flex-1 bg-kwift-yellow text-kwift-black py-2 rounded-lg font-semibold"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(activity.id)}
                        className="flex-1 bg-red-100 text-red-700 py-2 rounded-lg font-semibold hover:bg-red-200"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* All Registrations */}
        <section className="bg-white border border-kwift-border rounded-xl overflow-hidden">
          <div className="p-6 border-b border-kwift-border">
            <h3 className="text-xl font-bold">
              All Registrations
            </h3>

            <p className="text-sm text-kwift-grey mt-1">
              View all volunteer applications and their current statuses.
              Use Review Applications above to approve or reject applicants.
            </p>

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
          {loadingRegistrations ? (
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
                    <th className="p-4">Registration</th>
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
                        <button
                          onClick={() => setSelectedRegistration(item)}
                          className="text-kwift-black underline text-xs font-semibold"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Refresh */}
        <div className="flex justify-end mt-5">
          <button
            onClick={refreshData}
            className="text-sm font-semibold text-kwift-red hover:underline"
          >
            Refresh Activities and Registrations
          </button>
        </div>
      </main>

      {/* Add/Edit Activity Popup */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={handleCancel}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-between items-center p-6 border-b border-kwift-border">
              <h3 className="text-xl font-bold">
                {editingId ? "Edit Activity" : "Create New Activity"}
              </h3>

              <button
                onClick={handleCancel}
                className="text-2xl text-kwift-grey hover:text-kwift-black"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Activity Title
                </label>

                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  className="w-full border border-kwift-border rounded-lg px-4 py-3"
                  placeholder="Enter activity title"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Location
                </label>

                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  className="w-full border border-kwift-border rounded-lg px-4 py-3"
                  placeholder="Enter activity location"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Date
                </label>

                <input
                  type="text"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                  className="w-full border border-kwift-border rounded-lg px-4 py-3"
                  placeholder="e.g. 20 December 2026"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Category
                </label>

                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  className="w-full border border-kwift-border rounded-lg px-4 py-3"
                  placeholder="e.g. Community Support"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Maximum Volunteers
                </label>

                <input
                  type="number"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleChange}
                  min="1"
                  step="1"
                  required
                  className="w-full border border-kwift-border rounded-lg px-4 py-3"
                  placeholder="Enter maximum volunteers"
                />

                <p className="text-xs text-kwift-grey mt-2">
                  Set the maximum number of active volunteer registrations.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Description
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows="4"
                  className="w-full border border-kwift-border rounded-lg px-4 py-3"
                  placeholder="Describe the activity..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-5 py-3 border border-kwift-border rounded-lg font-semibold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-6 py-3 bg-kwift-yellow text-kwift-black rounded-lg font-semibold"
                >
                  {editingId ? "Save Changes" : "Create Activity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Registration Details Popup */}
      {selectedRegistration && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[60]"
          onClick={() => setSelectedRegistration(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-7 max-h-[90vh] overflow-y-auto"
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
                <p className="text-xs text-kwift-grey">
                  Volunteer Name
                </p>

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
                  <p className="text-xs text-kwift-grey">
                    Attendance Status
                  </p>

                  <p className="font-semibold">
                    {selectedRegistration.attendance_status || "Not Marked"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-kwift-grey">Submitted At</p>

                  <p className="font-medium text-sm">
                    {formatDate(selectedRegistration.registered_at)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-kwift-grey">
                    Attendance Marked At
                  </p>

                  <p className="font-medium text-sm">
                    {formatDate(selectedRegistration.attendance_marked_at)}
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

      {/* Application Review Popup */}
      {selectedReviewActivity && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => {
            if (!processingApplications) {
              setSelectedReviewActivity(null);
              setSelectedApplicationIds([]);
            }
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="bg-kwift-black text-white p-6 rounded-t-2xl">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <p className="text-kwift-yellow text-xs font-semibold uppercase tracking-wider">
                    Application Management
                  </p>

                  <h3 className="text-2xl font-bold mt-2">
                    Review Applications
                  </h3>

                  <p className="text-gray-300 text-sm mt-2">
                    {selectedReviewActivity.title}
                  </p>

                  <p className="text-gray-300 text-xs mt-1">
                    {selectedReviewActivity.location} · {selectedReviewActivity.date}
                  </p>
                </div>

                <button
                  disabled={processingApplications}
                  onClick={() => {
                    setSelectedReviewActivity(null);
                    setSelectedApplicationIds([]);
                  }}
                  className="text-2xl text-white hover:text-kwift-yellow disabled:opacity-50"
                >
                  &times;
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Application Summary */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                  <p className="text-sm text-yellow-800">
                    Pending Applications
                  </p>

                  <p className="text-3xl font-bold text-yellow-900 mt-1">
                    {pendingApplications.length}
                  </p>
                </div>

                <div className="bg-kwift-cream rounded-xl p-4">
                  <p className="text-sm text-kwift-grey">
                    Selected Applications
                  </p>

                  <p className="text-3xl font-bold mt-1">
                    {selectedApplicationIds.length}
                  </p>
                </div>
              </div>

              {/* Select All */}
              {pendingApplications.length > 0 && (
                <div className="flex items-center justify-between gap-3 mb-4">
                  <label className="flex items-center gap-3 cursor-pointer font-semibold text-sm">
                    <input
                      type="checkbox"
                      checked={
                        pendingApplications.length > 0 &&
                        pendingApplications.every((item) =>
                          selectedApplicationIds.some(
                            (id) => String(id) === String(item.id)
                          )
                        )
                      }
                      onChange={toggleSelectAllApplications}
                      disabled={processingApplications}
                      className="w-5 h-5 accent-yellow-500"
                    />

                    Select All Applications
                  </label>

                  <span className="text-xs text-kwift-grey">
                    {pendingApplications.length} applicant(s)
                  </span>
                </div>
              )}

              {/* Pending Applicant List */}
              {loadingRegistrations ? (
                <p className="text-center text-kwift-grey py-8">
                  Loading applications...
                </p>
              ) : pendingApplications.length === 0 ? (
                <div className="text-center bg-kwift-cream rounded-xl p-10">
                  <div className="text-4xl mb-3">✓</div>

                  <p className="font-bold text-lg">
                    No Pending Applications
                  </p>

                  <p className="text-sm text-kwift-grey mt-2">
                    All applications for this activity have been reviewed.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApplications.map((item) => {
                    const isSelected = selectedApplicationIds.some(
                      (id) => String(id) === String(item.id)
                    );

                    return (
                      <div
                        key={item.id}
                        className={`border rounded-xl p-4 transition ${
                          isSelected
                            ? "border-yellow-400 bg-yellow-50"
                            : "border-kwift-border bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() =>
                              toggleApplicationSelection(item.id)
                            }
                            disabled={processingApplications}
                            className="w-5 h-5 mt-1 accent-yellow-500 shrink-0"
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap justify-between items-start gap-2">
                              <div>
                                <h4 className="font-bold">
                                  {item.full_name || "Unknown Volunteer"}
                                </h4>

                                <p className="text-sm text-kwift-grey break-all mt-1">
                                  {item.email || "No email provided"}
                                </p>
                              </div>

                              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-yellow-100 text-yellow-800">
                                Pending Review
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
                              <div>
                                <p className="text-xs text-kwift-grey">
                                  Phone Number
                                </p>

                                <p className="font-medium">
                                  {item.phone || "Not provided"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-kwift-grey">
                                  Application Submitted
                                </p>

                                <p className="font-medium">
                                  {formatDate(item.registered_at)}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() => setSelectedRegistration(item)}
                              className="text-xs font-semibold text-kwift-red underline mt-3"
                            >
                              View Full Details
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Review Actions */}
              {pendingApplications.length > 0 && (
                <div className="border-t border-kwift-border mt-6 pt-5">
                  <p className="text-sm text-kwift-grey mb-4">
                    Select the applications you want to process.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() =>
                        processSelectedApplications("Rejected")
                      }
                      disabled={
                        selectedApplicationIds.length === 0 ||
                        processingApplications
                      }
                      className="flex-1 bg-red-100 text-red-700 py-3 rounded-lg font-semibold hover:bg-red-200 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Reject Selected
                    </button>

                    <button
                      onClick={() =>
                        processSelectedApplications("Approved")
                      }
                      disabled={
                        selectedApplicationIds.length === 0 ||
                        processingApplications
                      }
                      className="flex-1 bg-green-700 text-white py-3 rounded-lg font-semibold hover:bg-green-800 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {processingApplications
                        ? "Processing..."
                        : "Approve Selected"}
                    </button>
                  </div>
                </div>
              )}

              <button
                disabled={processingApplications}
                onClick={() => {
                  setSelectedReviewActivity(null);
                  setSelectedApplicationIds([]);
                }}
                className="w-full border border-kwift-border text-kwift-black py-3 rounded-lg mt-4 font-semibold hover:bg-kwift-cream disabled:opacity-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Management Popup */}
      {selectedAttendanceActivity && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedAttendanceActivity(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex justify-between items-start p-6 border-b border-kwift-border">
              <div>
                <p className="text-xs text-kwift-red font-semibold uppercase tracking-wider">
                  Volunteer Attendance
                </p>

                <h3 className="text-xl font-bold mt-1">
                  {selectedAttendanceActivity.title}
                </h3>

                <p className="text-sm text-kwift-grey mt-1">
                  {selectedAttendanceActivity.location}
                </p>

                <p className="text-sm text-kwift-grey">
                  {selectedAttendanceActivity.date}
                </p>
              </div>

              <button
                onClick={() => setSelectedAttendanceActivity(null)}
                className="text-2xl text-kwift-grey hover:text-black"
              >
                &times;
              </button>
            </div>

            <div className="p-6">
              {/* Attendance Summary */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-kwift-cream rounded-xl p-4">
                  <p className="text-sm text-kwift-grey">
                    Approved Volunteers
                  </p>

                  <p className="text-2xl font-bold">
                    {attendanceRegistrations.length}
                  </p>
                </div>

                <div className="bg-green-50 rounded-xl p-4">
                  <p className="text-sm text-green-700">Present</p>

                  <p className="text-2xl font-bold text-green-800">
                    {attendanceRegistrations.filter(
                      (item) => item.attendance_status === "Present"
                    ).length}
                  </p>
                </div>
              </div>

              <p className="text-sm text-kwift-grey mb-4">
                Tick the checkbox beside a volunteer's name to mark them present.
                Untick it to mark them absent.
              </p>

              {/* Volunteer List */}
              {loadingRegistrations ? (
                <p className="text-center text-kwift-grey py-8">
                  Loading volunteers...
                </p>
              ) : attendanceRegistrations.length === 0 ? (
                <div className="text-center bg-kwift-cream rounded-xl p-8">
                  <p className="font-semibold">
                    No approved volunteers yet.
                  </p>

                  <p className="text-sm text-kwift-grey mt-2">
                    Approved registrations will appear here.
                  </p>
                </div>
              ) : (
                <div className="border border-kwift-border rounded-xl overflow-hidden">
                  {attendanceRegistrations.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center justify-between gap-4 p-4 border-b last:border-b-0 border-kwift-border hover:bg-kwift-cream cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {item.full_name || "Unknown volunteer"}
                        </p>

                        <p className="text-xs text-kwift-grey break-all">
                          {item.email || "No email"}
                        </p>

                        <span
                          className={`inline-block mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
                            item.attendance_status === "Present"
                              ? "bg-green-100 text-green-800"
                              : item.attendance_status === "Absent"
                              ? "bg-red-100 text-red-800"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {item.attendance_status || "Not Marked"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-semibold text-kwift-black">
                          Present
                        </span>

                        <input
                          type="checkbox"
                          checked={item.attendance_status === "Present"}
                          onChange={(event) =>
                            updateAttendance(
                              item.id,
                              event.target.checked ? "Present" : "Absent"
                            )
                          }
                          className="w-5 h-5 accent-green-700 cursor-pointer"
                        />
                      </div>
                    </label>
                  ))}
                </div>
              )}

              <button
                onClick={() => setSelectedAttendanceActivity(null)}
                className="w-full bg-kwift-black text-white py-3 rounded-lg mt-6 font-semibold hover:opacity-90"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminActivities;
