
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

// Convert different backend response formats into a consistent array.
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
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    loadActivities();
  }, []);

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

      const normalizedActivities = normalizeActivities(data);

      if (
        !Array.isArray(data) &&
        !Array.isArray(data?.activities) &&
        !Array.isArray(data?.data)
      ) {
        console.error("Unexpected activities API response:", data);
        throw new Error("Unexpected response format from the server.");
      }

      setActivities(normalizedActivities);
      setMessage("");
    } catch (error) {
      console.error("Failed to load activities:", error);
      setActivities([]);
      setMessage(error.message || "Unable to connect to the server.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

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
        (response.ok ? "Activity deleted successfully." : "Failed to delete activity.")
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

  if (loading) {
    return (
      <div className="min-h-screen bg-kwift-cream flex items-center justify-center">
        <p className="text-kwift-grey">Loading activities...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Header */}
      <header className="bg-kwift-black text-white px-8 py-5">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">KWIFT</h1>
            <p className="text-sm text-gray-300">
              Admin Activity Management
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

      <main className="max-w-6xl mx-auto px-6 py-10">

        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold">
              Manage Activities
            </h2>

            <p className="text-kwift-grey mt-2">
              Create, edit and manage volunteer activities.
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

        {/* Activity List */}
        {activities.length === 0 ? (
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

      </main>

      {/* Add/Edit Popup */}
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

    </div>
  );
}

export default AdminActivities;
