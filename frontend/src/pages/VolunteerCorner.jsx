
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/volunteer";

function VolunteerCorner({ user, onBack }) {
  const [activities, setActivities] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const activityResponse = await fetch(
        `${API_URL}/activities`,
        { credentials: "include" }
      );

      const activityData = await activityResponse.json();

      if (!activityResponse.ok) {
        throw new Error("Unable to load activities.");
      }

      // Backend returns a direct array.
      setActivities(
        Array.isArray(activityData)
          ? activityData
          : activityData.activities || []
      );

      const registrationResponse = await fetch(
        `${API_URL}/my-registrations`,
        { credentials: "include" }
      );

      const registrationData = await registrationResponse.json();

      if (!registrationResponse.ok) {
        throw new Error("Unable to load registrations.");
      }

      // Backend returns a direct array.
      // It uses registration_id instead of id.
      const registrationList = Array.isArray(registrationData)
        ? registrationData
        : registrationData.registrations || [];

      setRegistrations(
        registrationList.map((registration) => ({
          ...registration,
          id: registration.registration_id ?? registration.id
        }))
      );

    } catch (error) {
      console.error("Failed to load volunteer data:", error);
      setMessage("Unable to load volunteer data. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function joinActivity(activityId) {
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          activity_id: activityId
        })
      });

      const data = await response.json();
      setMessage(data.message);

      if (response.ok) {
        await loadData();
      }
    } catch (error) {
      console.error("Registration failed:", error);
      setMessage("Unable to register. Please try again.");
    }
  }

  async function cancelRegistration(registrationId) {
    try {
      const response = await fetch(
        `${API_URL}/cancel/${registrationId}`,
        {
          method: "POST",
          credentials: "include"
        }
      );

      const data = await response.json();
      setMessage(data.message);

      if (response.ok) {
        await loadData();
      }
    } catch (error) {
      console.error("Cancellation failed:", error);
      setMessage("Unable to cancel registration. Please try again.");
    }
  }

  function isRegistered(activityId) {
    return registrations.some(
      (registration) =>
        registration.activity_id === activityId &&
        ["Pending", "Approved"].includes(registration.status)
    );
  }

  function getRegistration(activityId) {
    return registrations.find(
      (registration) =>
        registration.activity_id === activityId &&
        ["Pending", "Approved"].includes(registration.status)
    );
  }

  function getStatusStyle(status) {
    switch (status) {
      case "Approved":
        return "bg-green-100 text-green-700";
      case "Rejected":
        return "bg-red-100 text-red-700";
      case "Cancelled":
        return "bg-gray-200 text-gray-600";
      default:
        return "bg-yellow-100 text-yellow-800";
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
      <header className="bg-kwift-black text-white px-8 py-5">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">KWIFT</h1>
            <p className="text-sm text-gray-300">Volunteer Corner</p>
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
        <section className="mb-10">
          <p className="text-kwift-grey text-sm">
            Welcome, {user.full_name}
          </p>

          <h2 className="text-3xl font-bold mt-2">
            Make a Difference in Sarawak
          </h2>

          <p className="text-kwift-grey mt-3">
            Join community activities and support flood relief,
            clean water distribution and local awareness programmes.
          </p>
        </section>

        {message && (
          <div className="bg-white border border-kwift-border rounded-lg p-4 mb-6">
            {message}
          </div>
        )}

        <section className="mb-12">
          <h3 className="text-xl font-bold mb-5">
            Available Activities
          </h3>

          {activities.length === 0 ? (
            <p className="text-kwift-grey">
              No activities available at the moment.
            </p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activities.map((activity) => {
                const registered = isRegistered(activity.id);
                const userRegistration = getRegistration(activity.id);

                const capacity = Number(activity.capacity ?? 50);
                const activeCount = Number(activity.registration_count ?? 0);
                const availableSpots = Math.max(0, capacity - activeCount);
                const isFull = availableSpots === 0;

                return (
                  <div
                    key={activity.id}
                    className="bg-white border border-kwift-border rounded-xl p-6 flex flex-col"
                  >
                    <span className="text-sm text-kwift-red font-semibold">
                      {activity.category}
                    </span>

                    <h4 className="text-lg font-bold mt-3">
                      {activity.title}
                    </h4>

                    <p className="text-sm text-kwift-grey mt-3 flex-grow">
                      {activity.description}
                    </p>

                    <div className="text-sm mt-5 space-y-2">
                      <p>📍 {activity.location}</p>
                      <p>📅 {activity.date}</p>
                    </div>

                    <div className="mt-5 bg-kwift-cream rounded-lg p-4 space-y-2">
                      <p className="text-sm text-kwift-grey">
                        Active registrations:
                        <span className="font-bold text-kwift-black ml-1">
                          {activeCount}
                        </span>
                      </p>

                      <p className="text-sm text-kwift-grey">
                        Maximum volunteers:
                        <span className="font-bold text-kwift-black ml-1">
                          {capacity}
                        </span>
                      </p>

                      <div className="border-t border-kwift-border pt-2">
                        <p className={`text-sm font-bold ${
                          isFull ? "text-red-600" : "text-green-700"
                        }`}>
                          {isFull
                            ? "Activity Full"
                            : `${availableSpots} spots available`}
                        </p>
                      </div>
                    </div>

                    {registered && userRegistration && (
                      <div className="mt-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(userRegistration.status)}`}>
                          {userRegistration.status}
                        </span>
                      </div>
                    )}

                    <button
                      onClick={() => joinActivity(activity.id)}
                      disabled={registered || isFull}
                      className={`w-full mt-5 py-3 rounded-lg font-semibold ${
                        registered || isFull
                          ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                          : "bg-kwift-yellow text-kwift-black hover:opacity-90"
                      }`}
                    >
                      {registered
                        ? "Registered"
                        : isFull
                        ? "Activity Full"
                        : "Join Activity"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h3 className="text-xl font-bold mb-5">
            My Registrations
          </h3>

          {registrations.length === 0 ? (
            <div className="bg-white border border-kwift-border rounded-xl p-6">
              <p className="text-kwift-grey">
                You have not registered for any activities yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {registrations.map((registration) => (
                <div
                  key={registration.id}
                  className="bg-white border border-kwift-border rounded-xl p-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4"
                >
                  <div>
                    <h4 className="font-bold">
                      {registration.title}
                    </h4>

                    <p className="text-sm text-kwift-grey mt-2">
                      📍 {registration.location}
                    </p>

                    <p className="text-sm text-kwift-grey">
                      📅 {registration.date}
                    </p>

                    <div className="mt-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(registration.status)}`}>
                        {registration.status}
                      </span>
                    </div>
                  </div>

                  {registration.status === "Pending" && (
                    <button
                      onClick={() => cancelRegistration(registration.id)}
                      className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-semibold hover:bg-red-200"
                    >
                      Cancel Registration
                    </button>
                  )}

                  {registration.status === "Approved" && (
                    <span className="text-green-700 text-sm font-semibold">
                      Registration Approved
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default VolunteerCorner;
