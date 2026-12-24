import API_BASE_URL from "./config/api.js";

import { useState, useEffect } from "react";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import VolunteerCorner from "./pages/VolunteerCorner";
import AdminDashboard from "./pages/AdminDashboard";
import AdminActivities from "./pages/AdminActivities";
import AdminInfrastructureReports from "./pages/AdminInfrastructureReports";
import AdminReportDetails from "./pages/AdminReportDetails";
import AuthorityDashboard from "./pages/AuthorityDashboard";

// MODULE 03 - Authorities Locator
import AuthoritiesLocator from "./pages/AuthoritiesLocator";
import AdminLocations from "./pages/AdminLocations";

const API_URL = `${API_BASE_URL}/api/auth`;

function App() {
  const [currentPage, setCurrentPage] = useState("login");
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [selectedReportId, setSelectedReportId] = useState(null);

  // Check whether the user is already logged in
  useEffect(() => {
    fetch(`${API_URL}/me`, {
      credentials: "include"
    })
      .then(async (response) => {
        if (!response.ok) {
          return null;
        }

        const data = await response.json();
        return data.user;
      })
      .then((userData) => {
        if (userData) {
          setUser(userData);
        }
      })
      .catch(() => {
        console.log("No active login session.");
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

  // Handle logout
  async function handleLogout() {
    try {
      await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include"
      });

      setUser(null);
      setSelectedReportId(null);
      setCurrentPage("login");

    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  // Loading screen
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-kwift-cream flex items-center justify-center">
        <p className="text-kwift-grey">Loading KWIFT...</p>
      </div>
    );
  }

  // Login and registration pages
  if (!user) {
    return currentPage === "login" ? (
      <Login
        onRegisterClick={() => setCurrentPage("register")}
        onLoginSuccess={(userData) => setUser(userData)}
      />
    ) : (
      <Register
        onLoginClick={() => setCurrentPage("login")}
      />
    );
  }

  // Authority Staff Dashboard
if (user.role === "authority") {
  return (
    <AuthorityDashboard
      user={user}
      onLogout={handleLogout}
    />
  );
}

  // Admin Activity Management
  if (user.role === "admin" && currentPage === "admin-activities") {
    return (
      <AdminActivities
        onBack={() => setCurrentPage("dashboard")}
      />
    );
  }

// Admin Infrastructure Report Management
if (
  user.role === "admin" &&
  currentPage === "admin-infrastructure"
) {
  return (
    <AdminInfrastructureReports
      onBack={() => setCurrentPage("dashboard")}
      onViewReport={(reportId) => {
        setSelectedReportId(reportId);
        setCurrentPage("admin-report-details");
      }}
    />
  );
}

// Admin Infrastructure Report Details
if (
  user.role === "admin" &&
  currentPage === "admin-report-details" &&
  selectedReportId
) {
  return (
    <AdminReportDetails
      reportId={selectedReportId}
      onBack={() => {
        setSelectedReportId(null);
        setCurrentPage("admin-infrastructure");
      }}
    />
  );
}
// MODULE 03 - Admin Authority Location Management
if (
  user.role === "admin" &&
  currentPage === "admin-locations"
) {
  return (
    <AdminLocations
      user={user}
      onBack={() => setCurrentPage("dashboard")}
    />
  );
}

// Admin Dashboard
// Admin Dashboard
if (user.role === "admin") {
  return (
    <AdminDashboard
      user={user}
      onLogout={handleLogout}
      onManageActivities={() =>
        setCurrentPage("admin-activities")
      }
      onManageInfrastructure={() =>
        setCurrentPage("admin-infrastructure")
      }
      onManageLocations={() =>
        setCurrentPage("admin-locations")
      }
    />
  );
}

  // Volunteer Corner page
  if (currentPage === "volunteer") {
    return (
      <VolunteerCorner
        user={user}
        onBack={() => setCurrentPage("dashboard")}
      />
    );
  }

  // MODULE 03 - Authorities Locator page
  if (currentPage === "authorities") {
    return (
      <AuthoritiesLocator
        user={user}
        onBack={() => setCurrentPage("dashboard")}
      />
    );
  }

  // General User / Volunteer Dashboard
  return (
    <Dashboard
      user={user}
      onLogout={handleLogout}
      onVolunteerClick={() => setCurrentPage("volunteer")}
      onAuthoritiesClick={() => setCurrentPage("authorities")}
    />
  );
}

export default App;
