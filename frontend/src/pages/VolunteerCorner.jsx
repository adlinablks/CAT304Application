import API_BASE_URL from "../config/api.js";

import { useEffect, useState } from "react";

const API_URL = `${API_BASE_URL}/api/volunteer`;

// Convert event dates into timestamps for sorting.
function getActivityTimestamp(dateValue) {
  if (!dateValue) return null;

  const value = String(dateValue).trim();

  // Support YYYY-MM-DD format.
  const isoMatch = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).getTime();
  }

  // Support DD/MM/YYYY format.
  const normalMatch = value.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
  );

  if (normalMatch) {
    const [, day, month, year] = normalMatch;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).getTime();
  }

  const parsedDate = new Date(value);

  return isNaN(parsedDate.getTime())
    ? null
    : parsedDate.getTime();
}

// Check whether an activity has already passed.
function isPastActivity(activity) {
  const timestamp = getActivityTimestamp(activity.date);

  if (timestamp === null) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return timestamp < today.getTime();
}

function VolunteerCorner({ user, onBack }) {
  const [activities, setActivities] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [selectedActivity, setSelectedActivity] = useState(null);

  // Track the specific activity being submitted.
  const [submittingActivityId, setSubmittingActivityId] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  // Load activities and the user's registrations.
  async function loadData() {
    try {
      const activityResponse = await fetch(
        `${API_URL}/activities`,
        { credentials: "include" }
      );

      const activityData = await activityResponse.json();

      if (!activityResponse.ok) {
        throw new Error(
          activityData.message || "Unable to load activities."
        );
      }

      const activityList = Array.isArray(activityData)
        ? activityData
        : activityData.activities || [];

      setActivities(
        activityList.map((activity) => ({
          ...activity,
          id: activity.id ?? activity.activity_id
        }))
      );

      const registrationResponse = await fetch(
        `${API_URL}/my-registrations`,
        { credentials: "include" }
      );

      const registrationData = await registrationResponse.json();

      if (!registrationResponse.ok) {
        throw new Error(
          registrationData.message || "Unable to load registrations."
        );
      }

      const registrationList = Array.isArray(registrationData)
        ? registrationData
        : registrationData.registrations || [];

      // Normalize registration and activity IDs.
      setRegistrations(
        registrationList.map((registration) => ({
          ...registration,
          id: registration.registration_id ?? registration.id,
          activity_id:
            registration.activity_id ?? registration.activityId
        }))
      );

      return true;

    } catch (error) {
      console.error("Failed to load volunteer data:", error);

      setMessage(
        error.message || "Unable to load volunteer data. Please try again."
      );

      return false;

    } finally {
      setLoading(false);
    }
  }

  // Register for a specific activity.
  async function joinActivity(activityId) {
    if (submittingActivityId !== null) return;

    setSubmittingActivityId(activityId);
    setMessage("");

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

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      // Reload the activities and registrations.
      const refreshed = await loadData();

      if (refreshed) {
        setMessage(
          data.message || "Successfully registered for activity."
        );
      } else {
        setMessage(
          "Registration submitted, but the latest registration list could not be loaded. Please refresh the page."
        );
      }

    } catch (error) {
      console.error("Registration failed:", error);

      setMessage(
        error.message || "Unable to register. Please try again."
      );

    } finally {
      setSubmittingActivityId(null);
    }
  }

  // Confirm registration before submitting.
  async function confirmRegistration() {
    if (!selectedActivity || submittingActivityId !== null) return;

    const activityId = selectedActivity.id;

    setSelectedActivity(null);

    await joinActivity(activityId);
  }

  // Cancel an existing registration.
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

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel registration.");
      }

      setMessage(data.message || "Registration cancelled successfully.");

      await loadData();

    } catch (error) {
      console.error("Cancellation failed:", error);

      setMessage(
        error.message || "Unable to cancel registration. Please try again."
      );
    }
  }

  // Get the user's registration for an activity.
  function getRegistration(activityId) {
    return registrations.find(
      (registration) =>
        String(registration.activity_id) === String(activityId) &&
        ["Pending", "Approved", "Rejected"].includes(registration.status)
    );
  }

  // Check whether the user is already registered.
  function isRegistered(activityId) {
    const registration = getRegistration(activityId);

    return registration &&
      ["Pending", "Approved"].includes(registration.status);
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

  // Separate upcoming and past activities.
  const upcomingActivities = activities
    .filter((activity) => !isPastActivity(activity))
    .sort((a, b) => {
      const dateA = getActivityTimestamp(a.date);
      const dateB = getActivityTimestamp(b.date);

      if (dateA === null) return 1;
      if (dateB === null) return -1;

      return dateA - dateB;
    });

  const pastActivities = activities
    .filter((activity) => isPastActivity(activity))
    .sort((a, b) => {
      return (
        getActivityTimestamp(b.date) -
        getActivityTimestamp(a.date)
      );
    });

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

        {/* Welcome Section */}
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

        {/* Notification */}
        {message && (
          <div className="bg-white border border-kwift-border rounded-lg p-4 mb-6 flex justify-between items-center">
            <p>{message}</p>

            <button
              onClick={() => setMessage("")}
              className="text-gray-500 font-bold ml-4"
            >
              ×
            </button>
          </div>
        )}

        {/* Upcoming Activities */}
        <section className="mb-12">
          <div className="mb-5">
            <h3 className="text-xl font-bold">
              Upcoming Activities
            </h3>

            <p className="text-sm text-kwift-grey mt-1">
              Activities are arranged according to their upcoming dates.
            </p>
          </div>

          {upcomingActivities.length === 0 ? (
            <p className="text-kwift-grey">
              No upcoming activities available at the moment.
            </p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingActivities.map((activity) => {
                const userRegistration = getRegistration(activity.id);
                const registered = isRegistered(activity.id);
                const rejected = userRegistration?.status === "Rejected";

                const capacity = Number(activity.capacity ?? 50);
                const activeCount = Number(
                  activity.registration_count ?? 0
                );

                const availableSpots = Math.max(
                  0,
                  capacity - activeCount
                );

                const isFull = availableSpots === 0;

                // Check whether THIS activity is being submitted.
                const isSubmitting =
                  String(submittingActivityId) === String(activity.id);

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
                        <p
                          className={`text-sm font-bold ${
                            isFull
                              ? "text-red-600"
                              : "text-green-700"
                          }`}
                        >
                          {isFull
                            ? "Activity Full"
                            : `${availableSpots} spots available`}
                        </p>
                      </div>
                    </div>

                    {userRegistration && (
                      <div className="mt-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                            userRegistration.status
                          )}`}
                        >
                          {userRegistration.status}
                        </span>
                      </div>
                    )}

                    <button
                      onClick={() => setSelectedActivity(activity)}
                      disabled={
                        registered ||
                        rejected ||
                        isFull ||
                        isSubmitting
                      }
                      className={`w-full mt-5 py-3 rounded-lg font-semibold ${
                        registered || rejected || isFull || isSubmitting
                          ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                          : "bg-kwift-yellow text-kwift-black hover:opacity-90"
                      }`}
                    >
                      {registered
                        ? "Registered"
                        : rejected
                        ? "Rejected"
                        : isFull
                        ? "Activity Full"
                        : isSubmitting
                        ? "Submitting..."
                        : "Join Activity"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Past Events Archive */}
        <section className="mb-12">
          <div className="mb-5">
            <h3 className="text-xl font-bold">
              Past Events Archive
            </h3>

            <p className="text-sm text-kwift-grey mt-1">
              Explore previously completed community activities.
            </p>
          </div>

          {pastActivities.length === 0 ? (
            <div className="bg-white border border-kwift-border rounded-xl p-6">
              <p className="text-kwift-grey">
                No past events available yet.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastActivities.map((activity) => (
                <div
                  key={activity.id}
                  className="bg-white border border-kwift-border rounded-xl p-6 flex flex-col"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-kwift-red font-semibold">
                      {activity.category}
                    </span>

                    <span className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full font-semibold">
                      Completed
                    </span>
                  </div>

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
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My Registrations */}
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
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                          registration.status
                        )}`}
                      >
                        {registration.status}
                      </span>
                    </div>
                  </div>

                  {registration.status === "Pending" && (
                    <button
                      onClick={() =>
                        cancelRegistration(registration.id)
                      }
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

      {/* Registration Confirmation Modal */}
      {selectedActivity && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">

            <h3 className="text-xl font-bold">
              Confirm Registration
            </h3>

            <p className="text-sm text-kwift-grey mt-3">
              Are you sure you want to register for this activity?
            </p>

            <div className="bg-kwift-cream rounded-lg p-4 mt-5 space-y-3">
              <h4 className="font-bold text-lg">
                {selectedActivity.title}
              </h4>

              <p className="text-sm">
                📅 {selectedActivity.date}
              </p>

              <p className="text-sm">
                📍 {selectedActivity.location}
              </p>

              <p className="text-sm">
                🏷️ {selectedActivity.category}
              </p>
            </div>

            <p className="text-xs text-kwift-grey mt-4">
              Please ensure that you are available on the event date
              before confirming your registration.
            </p>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setSelectedActivity(null)}
                disabled={submittingActivityId !== null}
                className="flex-1 border border-kwift-border text-kwift-black py-3 rounded-lg font-semibold hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={confirmRegistration}
                disabled={submittingActivityId !== null}
                className="flex-1 bg-kwift-yellow text-kwift-black py-3 rounded-lg font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {submittingActivityId !== null
                  ? "Submitting..."
                  : "Confirm"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default VolunteerCorner;
