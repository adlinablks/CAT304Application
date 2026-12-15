
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/admin";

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

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedRegistration, setSelectedRegistration] = useState(null);

  // Load activities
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
        throw new Error("Unexpected response format from the server.");
      }

      setActivities(normalizeActivities(data));
    } catch (error) {
      console.error("Failed to load activities:", error);
      setMessage(error.message || "Unable to load activities.");
      setMessageType("error");
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }

  // Load all volunteer registrations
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
      setRegistrations([]);
      setMessage(error.message || "Unable to load registrations.");
      setMessageType("error");
    } finally {
      setLoadingRegistrations(false);
    }
  }

  useEffect(() => {
    loadActivities();
    loadRegistrations();
  }, []);

  // Open Add Activity popup
  function handleAdd() {
    setFormData({ ...emptyForm });
    setEditingId(null);
    setShowForm(true);
    setMessage("");
  }

  // Open Edit Activity popup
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

  // Close popup
  function handleCancel() {
    setShowForm(false);
    setFormData({ ...emptyForm });
    setEditingId(null);
  }

  // Handle form input
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  // Create or update activity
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

  // Delete activity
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
      }
    } catch (error) {
      console.error("Failed to delete activity:", error);
      setMessage("Unable to delete activity.");
      setMessageType("error");
    }
  }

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

  // Search and filter registrations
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

  // Refresh page data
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
              {activities.map((activity) => (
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

                  <div className="flex gap-3 mt-6">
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
              ))}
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
              Review and manage volunteer applications for your activities.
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
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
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

export default AdminActivities;
