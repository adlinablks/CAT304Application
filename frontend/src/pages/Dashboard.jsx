
import { useState } from "react";
import InfrastructureReport from "./InfrastructureReport";
import FloodPrediction from "./FloodPrediction";

function Dashboard({ user, onLogout, onVolunteerClick }) {

  const [activeModule, setActiveModule] = useState(null);

  // Module 1 - Flood Prediction
  if (activeModule === "flood") {
    return (
      <FloodPrediction
        onBack={() => setActiveModule(null)}
      />
    );
  }

<<<<<<< HEAD
=======
  // Module 2 - Infrastructure Report
  if (activeModule === "02") {
    return (
      <InfrastructureReport
        user={user}
        onBack={() => setActiveModule(null)}
        onLogout={onLogout}
      />
    );
  }
  
>>>>>>> d1f8a610a667c7a29e92b77a978766d27a966295
  const modules = [
    {
      icon: "🌧️",
      title: "Flood Monitoring",
      description:
<<<<<<< HEAD
        "Monitor water levels, receive flood alerts and stay informed about potential flood risks.",
      number: "01",
      action: "View Flood Prediction",
      onClick: () => setActiveModule("flood")
=======
        "View flood risk estimates, rainfall forecasts and receive experimental flood alerts.",
      number: "01"
>>>>>>> d1f8a610a667c7a29e92b77a978766d27a966295
    },
    {
      icon: "🔧",
      title: "Infrastructure Maintenance",
      description:
        "Submit maintenance requests and report water infrastructure problems with photos.",
      number: "02",
      action: "Explore Maintenance"
    },
    {
      icon: "💧",
      title: "Clean Water Centres",
      description:
        "Find clean water distribution centres and access important water supply information.",
      number: "03",
      action: "Find Water Centres"
    },
    {
      icon: "🤝",
      title: "Volunteer Registration",
      description:
        "Join community response activities and register to support flood-affected communities.",
      number: "04",
      action: "Explore Activities",
      onClick: onVolunteerClick
    }
  ];

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Navigation Bar */}
      <header className="bg-white border-b border-kwift-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">

          <div>
            <h1 className="text-3xl font-bold text-kwift-black">
              KWIFT<span className="text-kwift-yellow">.</span>
            </h1>

            <p className="text-xs text-kwift-grey mt-1">
              Kuching Water Infrastructure & Flood Tracking
            </p>
          </div>

          <button
            onClick={onLogout}
            className="bg-kwift-black text-white px-5 py-2 rounded-lg hover:opacity-80 transition"
          >
            Logout
          </button>

        </div>
      </header>

      {/* Main Dashboard */}
      <main className="max-w-7xl mx-auto px-6 py-12">

        {/* Welcome Section */}
        <section className="mb-10">
          <p className="text-sm font-semibold text-kwift-red uppercase tracking-widest">
            User Dashboard
          </p>

          <h2 className="text-3xl md:text-4xl font-bold text-kwift-black mt-3">
            Welcome, {user.full_name}!
          </h2>

          <p className="text-kwift-grey mt-3 max-w-2xl">
            Welcome to KWIFT. Access flood monitoring, infrastructure
            maintenance, clean water information and community volunteering
            services in one place.
          </p>
        </section>

        {/* Account Information */}
        <section className="bg-white border border-kwift-border rounded-xl p-6 mb-10">
          <h3 className="text-lg font-bold text-kwift-black">
            Account Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">

            <div>
              <p className="text-sm text-kwift-grey">Full Name</p>
              <p className="font-medium mt-1">{user.full_name}</p>
            </div>

            <div>
              <p className="text-sm text-kwift-grey">Email Address</p>
              <p className="font-medium mt-1">{user.email}</p>
            </div>

            <div>
              <p className="text-sm text-kwift-grey">Account Type</p>
              <p className="font-medium mt-1">
                {user.role === "general_user"
                  ? "General User"
                  : user.role === "volunteer"
                  ? "Volunteer"
                  : user.role}
              </p>
            </div>

          </div>
        </section>

        {/* KWIFT Modules */}
        <section>

          <div className="mb-6">
            <p className="text-sm font-semibold text-kwift-red uppercase tracking-widest">
              Explore KWIFT
            </p>

            <h3 className="text-2xl font-bold text-kwift-black mt-2">
              Our Main Services
            </h3>

            <p className="text-kwift-grey mt-2">
              Explore the four main services provided by KWIFT.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

<<<<<<< HEAD
            {modules.map((module) => (
              <div
                key={module.number}
                className="bg-white border border-kwift-border rounded-xl p-7 hover:shadow-md transition flex flex-col"
              >

                {/* Module Icon and Number */}
                <div className="flex justify-between items-start">
=======
            {modules.map((module) => {

              const handleModuleClick =
                module.number === "01"
                  ? () => setActiveModule("flood")
                  : module.number === "04"
                  ? onVolunteerClick
                  : undefined;

              return (
                <div
                  key={module.number}
                  onClick={handleModuleClick}
                  role={handleModuleClick ? "button" : undefined}
                  tabIndex={handleModuleClick ? 0 : undefined}
                  onKeyDown={
                    handleModuleClick
                      ? (event) => {
                          if (
                            event.key === "Enter" ||
                            event.key === " "
                          ) {
                            event.preventDefault();
                            handleModuleClick();
                          }
                        }
                      : undefined
                  }
                  className={`bg-white border border-kwift-border rounded-xl p-7 hover:shadow-md transition ${
                    handleModuleClick ? "cursor-pointer" : ""
                  }`}
                >

                  <div className="flex justify-between items-start">

                    <div className="text-4xl">
                      {module.icon}
                    </div>

                    <span className="text-sm font-bold text-kwift-yellow">
                      {module.number}
                    </span>
>>>>>>> d1f8a610a667c7a29e92b77a978766d27a966295

                  </div>

                  <h4 className="text-xl font-bold text-kwift-black mt-5">
                    {module.title}
                  </h4>

                {/* Module Information */}
                <h4 className="text-xl font-bold text-kwift-black mt-5">
                  {module.title}
                </h4>

                <p className="text-sm text-kwift-grey mt-3 leading-6 min-h-[72px]">
                  {module.description}
                </p>

<<<<<<< HEAD
                {/* Consistent Action Button */}
                <div className="mt-auto pt-6">
                  <button
                    onClick={module.onClick}
                    className="w-full bg-kwift-yellow text-kwift-black font-semibold px-5 py-3 rounded-lg hover:bg-kwift-red hover:text-white transition-all duration-300 flex justify-center items-center gap-2"
                  >
                    {module.action}
                    <span>→</span>
                  </button>
                </div>
=======
                {module.number === "02" && (
  <button
    type="button"
    onClick={() => setActiveModule("02")}
    className="text-sm font-semibold text-kwift-red mt-5 cursor-pointer"
  >
    Report an Issue →
  </button>
)}

                {/* MODULE 03 - Authorities Locator */}
                {module.number === "03" && (
                  <p className="text-sm font-semibold text-kwift-red mt-5">
                    Find Locations →
                  </p>
                )}

                {module.number === "04" && (
                  <p className="text-sm font-semibold text-kwift-red mt-5">
                    Explore Activities →
                  </p>
>>>>>>> d1f8a610a667c7a29e92b77a978766d27a966295

                  {module.number === "01" && (
                    <p className="mt-6 text-kwift-red font-semibold hover:underline">
                      View Flood Prediction →
                    </p>
                  )}

                  {module.number === "04" && (
                    <p className="mt-6 text-kwift-red font-semibold hover:underline">
                      Explore Activities →
                    </p>
                  )}

                </div>
              );
            })}

          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-xs text-kwift-grey mt-16 pb-6">
          © 2026 KWIFT | Sarawak, Malaysia
        </footer>

      </main>
    </div>
  );
}

export default Dashboard;
