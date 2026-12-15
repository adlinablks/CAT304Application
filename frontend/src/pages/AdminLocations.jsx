
import { useState, useEffect } from "react";
import AdminAuthoritiesFeedback from "./AdminAuthoritiesFeedback";

import {
  getLocations,
  addLocation,
  updateLocation,
  deleteLocation as deleteLocationApi
} from "./authoritiesApi";

const categoryLabels = {
  water: "Water Distribution Centre",
  water_provider: "Water Supply Provider",
  authority: "Local Authority",
};

const emptyForm = {
  name: "",
  category: "water",
  area: "",
  address: "",
  hours: "",
  contact: "",
  status: "Not verified",
  latitude: "",
  longitude: "",
};

function AdminLocations({ user, onBack, initialLocations = [] }) {
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadLocations() {
    setLoading(true);
    setError("");

    try {
      const data = await getLocations();

      if (!Array.isArray(data)) {
        throw new Error("Invalid location data received.");
      }

      setLocations(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLocations();
  }, []);

  const filtered = locations.filter((location) =>
    `${location.name} ${location.area} ${location.address} ${
      categoryLabels[location.category] || location.category
    } ${location.category}`
      .toLowerCase()
      .includes(search.toLowerCase().trim())
  );

  function updateField(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function saveLocation(e) {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      if (editingId !== null) {
        await updateLocation(editingId, form);
      } else {
        await addLocation(form);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadLocations();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function editLocation(location) {
    setForm({
      ...emptyForm,
      ...location,
      hours: location.hours ?? "",
      contact: location.contact ?? "",
      latitude: location.latitude ?? "",
      longitude: location.longitude ?? "",
      status: location.status ?? "Not verified",
    });

    setEditingId(location.id);
    setShowForm(true);
  }

  async function deleteLocation(id) {
    if (
      !window.confirm(
        "Are you sure you want to delete this location?"
      )
    ) {
      return;
    }

    setError("");

    try {
      await deleteLocationApi(id);
      await loadLocations();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Header */}
      <header className="bg-kwift-black text-white px-6 py-5">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">
              KWIFT <span className="text-kwift-yellow">ADMIN</span>
            </h1>
            <p className="text-sm text-gray-300">
              Authorities Management
            </p>
          </div>

          <button
            onClick={onBack}
            className="bg-kwift-yellow text-black px-4 py-2 rounded-lg font-semibold"
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <p className="text-kwift-red text-sm font-bold">
          ADMINISTRATION
        </p>

        <h2 className="text-3xl font-bold mt-2">
          Manage Locations
        </h2>

        <p className="text-kwift-grey mt-2 mb-6">
          Add, update and manage water distribution centres,
          water supply providers and local authorities.
        </p>

        <div className="bg-yellow-50 border border-kwift-yellow rounded-lg p-4 mb-6 text-sm">
          Changes to location information will be saved
          to the KWIFT database.
        </div>

        {/* Loading State */}
        {loading && (
          <div
            role="status"
            className="bg-white border border-kwift-border rounded-xl p-4 mb-6"
          >
            Loading locations...
          </div>
        )}

        {/* Error State */}
        {error && (
          <div
            role="alert"
            className="bg-red-50 text-red-700 rounded-xl p-4 mb-6"
          >
            {error}
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            ["Total Locations", locations.length],
            [
              "Water Centres",
              locations.filter(
                (l) => l.category === "water"
              ).length,
            ],
            [
              "Water Supply Providers",
              locations.filter(
                (l) => l.category === "water_provider"
              ).length,
            ],
            [
              "Local Authorities",
              locations.filter(
                (l) => l.category === "authority"
              ).length,
            ],
          ].map(([label, count]) => (
            <div
              key={label}
              className="bg-white border border-kwift-border rounded-xl p-5"
            >
              <p className="text-kwift-grey text-sm">
                {label}
              </p>
              <p className="text-3xl font-bold mt-2">
                {loading ? "..." : count}
              </p>
            </div>
          ))}
        </div>

        {/* Search and Add Location */}
        <div className="flex flex-wrap gap-4 mb-6">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, area, address or category..."
            className="flex-1 bg-white border border-kwift-border rounded-lg p-3"
          />

          <button
            onClick={() => {
              setForm(emptyForm);
              setEditingId(null);
              setShowForm(true);
            }}
            disabled={saving}
            className="bg-kwift-yellow px-5 py-3 rounded-lg font-bold disabled:opacity-50"
          >
            + Add Location
          </button>
        </div>

        {/* Add / Edit Form */}
        {showForm && (
          <form
            onSubmit={saveLocation}
            className="bg-white border border-kwift-border rounded-xl p-6 mb-8"
          >
            <h3 className="text-xl font-bold mb-5">
              {editingId !== null
                ? "Edit Location"
                : "Add New Location"}
            </h3>

            <div className="grid md:grid-cols-2 gap-4">
              {[
                ["name", "Location Name"],
                ["area", "Area"],
                ["address", "Full Address"],
                ["hours", "Operating Hours"],
                ["contact", "Contact Number"],
              ].map(([name, label]) => (
                <div key={name}>
                  <label
                    htmlFor={`location-${name}`}
                    className="block text-sm font-semibold mb-2"
                  >
                    {label}
                  </label>

                  <input
                    id={`location-${name}`}
                    name={name}
                    value={form[name] ?? ""}
                    onChange={updateField}
                    required
                    className="w-full border border-kwift-border rounded-lg p-3"
                  />
                </div>
              ))}

              {/* Location Category */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Category
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={updateField}
                  className="w-full border border-kwift-border rounded-lg p-3"
                >
                  <option value="water">
                    Water Distribution Centre
                  </option>

                  <option value="water_provider">
                    Water Supply Provider
                  </option>

                  <option value="authority">
                    Local Authority
                  </option>
                </select>

                {form.category === "water_provider" && (
                  <p className="text-xs text-kwift-grey mt-2">
                    Water supply providers are not necessarily
                    confirmed water collection centres.
                  </p>
                )}
              </div>

              {/* Availability */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Availability
                </label>

                <select
                  name="status"
                  value={form.status}
                  onChange={updateField}
                  className="w-full border border-kwift-border rounded-lg p-3"
                >
                  <option>Not verified</option>
                  <option>Available</option>
                  <option>Limited</option>
                  <option>Unavailable</option>
                </select>
              </div>

              {/* Latitude */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Latitude
                </label>

                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  name="latitude"
                  value={form.latitude ?? ""}
                  onChange={updateField}
                  className="w-full border border-kwift-border rounded-lg p-3"
                />
              </div>

              {/* Longitude */}
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Longitude
                </label>

                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  name="longitude"
                  value={form.longitude ?? ""}
                  onChange={updateField}
                  className="w-full border border-kwift-border rounded-lg p-3"
                />
              </div>
            </div>

            <p className="text-xs text-kwift-grey mt-4">
              Leave both coordinates empty if the exact
              location has not been verified.
            </p>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                disabled={saving}
                className="bg-kwift-yellow px-5 py-2 rounded-lg font-semibold disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Location"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowForm(false)}
                className="border border-kwift-border px-5 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Locations Table */}
        {!loading && (
          <div className="bg-white border border-kwift-border rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100">
                <tr>
                  {[
                    "Location",
                    "Category",
                    "Area",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th key={heading} className="p-4">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filtered.map((location) => (
                  <tr
                    key={location.id}
                    className="border-t border-kwift-border"
                  >
                    <td className="p-4 font-semibold">
                      {location.name}
                    </td>

                    <td className="p-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          location.category === "water"
                            ? "bg-blue-100 text-blue-700"
                            : location.category === "water_provider"
                            ? "bg-teal-100 text-teal-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {categoryLabels[location.category] ||
                          location.category}
                      </span>
                    </td>

                    <td className="p-4">
                      {location.area}
                    </td>

                    <td className="p-4">
                      {location.status}
                    </td>

                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => editLocation(location)}
                          disabled={saving}
                          className="bg-kwift-yellow px-3 py-2 rounded-lg"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteLocation(location.id)}
                          disabled={saving}
                          className="bg-kwift-red text-white px-3 py-2 rounded-lg"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-8 text-center text-kwift-grey"
                    >
                      {error
                        ? "Unable to display locations."
                        : "No matching locations found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Admin Feedback Management */}
        <AdminAuthoritiesFeedback />

      </main>
    </div>
  );
}

export default AdminLocations;
