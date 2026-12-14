import { useState, useEffect } from "react";
import AuthoritiesMap from "./AuthoritiesMap";
import AuthoritiesFeedback from "./AuthoritiesFeedback";
import EmergencyHotline from "./EmergencyHotline";
import { getLocations } from "./authoritiesApi";

// Temporary compatibility for authorities-preview.html
// Actual user interface uses Supabase data only.
export const locations = [
  {
    id: 1,
    name: "Water Distribution Centre A",
    category: "water",
    area: "Petra Jaya",
    address: "Sample location, Petra Jaya",
    hours: "Pending verification",
    contact: "Pending verification",
    status: "Not verified",
  },
  {
    id: 2,
    name: "Water Distribution Centre B",
    category: "water",
    area: "Satok",
    address: "Sample location, Satok",
    hours: "Pending verification",
    contact: "Pending verification",
    status: "Not verified",
  },
  ...[
    [3, "Jabatan Kerja Raya (JKR)", "Kuching"],
    [4, "Jabatan Bomba dan Penyelamat", "Kuching"],
    [5, "Dewan Bandaraya Kuching Utara (DBKU)", "Kuching Utara"],
    [6, "Majlis Bandaraya Kuching Selatan (MBKS)", "Kuching Selatan"],
    [7, "Jabatan Pengairan dan Saliran (JPS)", "Kuching"],
  ].map(([id, name, area]) => ({
    id,
    name,
    category: "authority",
    area,
    address: `${area}, Sarawak`,
    hours: "Pending verification",
    contact: "Pending verification",
    status: "Not verified",
  })),
];

const categoryInfo = {
  water: {
    label: "Water Distribution Centre",
    icon: "\uD83D\uDCA7",
    color: "text-blue-700",
  },
  water_provider: {
    label: "Water Supply Provider",
    icon: "\uD83D\uDEB0",
    color: "text-teal-700",
  },
  authority: {
    label: "Local Authority",
    icon: "\uD83C\uDFE2",
    color: "text-red-700",
  },
};

const providerWebsites = {
  "Sarawak Water - Southern Region":
    "https://sarawakwater.com/",
  "Jabatan Bekalan Air Luar Bandar (JBALB) Sarawak":
    "https://jbalb.sarawak.gov.my/",
};

function isWaterLocation(location) {
  return ["water", "water_provider"].includes(
    location.category
  );
}

function getPhoneNumber(contact) {
  const match = String(contact || "").match(
    /\+?\d[\d\s-]{6,}\d/
  );

  if (!match) return null;

  return match[0].replace(/[^\d+]/g, "");
}

function LocationCard({ location, expanded, onToggle }) {
  const info = categoryInfo[location.category] || {
    label: "Location",
    icon: "\uD83D\uDCCD",
    color: "text-kwift-grey",
  };

  const website = providerWebsites[location.name];
  const phone = getPhoneNumber(location.contact);

  const status = location.status || "Not verified";

  const statusColors = {
    Available: "bg-green-100 text-green-700",
    Limited: "bg-yellow-100 text-yellow-700",
    Unavailable: "bg-red-100 text-red-700",
    "Not verified": "bg-gray-100 text-gray-600",
  };

  return (
    <article className="bg-white border border-kwift-border rounded-xl p-6 flex flex-col">

      <div className="flex items-start justify-between gap-3">
        <span className="text-3xl">
          {info.icon}
        </span>

        <span
          className={`text-xs px-3 py-1 rounded-full ${
            statusColors[status] || statusColors["Not verified"]
          }`}
        >
          {status}
        </span>
      </div>

      <p className={`text-xs font-semibold uppercase mt-4 ${info.color}`}>
        {info.label}
      </p>

      <h4 className="text-lg font-bold mt-1">
        {location.name}
      </h4>

      <p className="text-sm text-kwift-grey mt-2">
        {"\uD83D\uDCCD"} {location.area}
      </p>

      {location.category === "water_provider" && (
        <p className="text-xs text-teal-700 bg-teal-50 rounded-lg p-3 mt-3">
          Provider office only. Contact the provider for
          confirmed water collection arrangements.
        </p>
      )}

      {expanded && (
        <div className="border-t border-kwift-border mt-4 pt-4 space-y-3 text-sm">

          <p>
            <strong>Address:</strong>{" "}
            {location.address || "Not provided"}
          </p>

          <p>
            <strong>Operating Hours:</strong>{" "}
            {location.hours || "Contact office to confirm"}
          </p>

          <p>
            <strong>Contact:</strong>{" "}
            {location.contact || "Not provided"}
          </p>

          <p>
            <strong>Availability:</strong> {status}
          </p>

          <div className="flex flex-wrap gap-2 pt-2">

            {phone && (
              <a
                href={`tel:${phone}`}
                className="bg-kwift-yellow px-4 py-2 rounded-lg font-semibold"
              >
                {location.category === "water_provider"
                  ? "Contact Provider"
                  : "Call Contact"}
              </a>
            )}

            {location.category === "water_provider" && website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-kwift-border px-4 py-2 rounded-lg font-semibold"
              >
                Visit Official Website
              </a>
            )}

          </div>

        </div>
      )}

      <div className="mt-auto pt-5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
          className="w-full bg-kwift-yellow rounded-lg py-2 font-semibold cursor-pointer"
        >
          {expanded ? "Hide Details" : "View Details"}
        </button>
      </div>

    </article>
  );
}

function AuthoritiesLocator({ user, onBack }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const [databaseLocations, setDatabaseLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadLocations() {
      setLoading(true);
      setError("");

      try {
        const data = await getLocations();

        if (!Array.isArray(data)) {
          throw new Error("Invalid location data received.");
        }

        if (active) {
          setDatabaseLocations(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to retrieve locations."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLocations();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const query = searchQuery.toLowerCase().trim();

  const filteredLocations = databaseLocations.filter(
    (location) => {
      const searchableText = [
        location.name,
        location.area,
        location.address,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        searchableText.includes(query);

      const matchesCategory =
        selectedCategory === "all" ||
        (
          selectedCategory === "water" &&
          isWaterLocation(location)
        ) ||
        (
          selectedCategory === "authority" &&
          location.category === "authority"
        );

      return matchesSearch && matchesCategory;
    }
  );

  const waterLocations = filteredLocations.filter(
    isWaterLocation
  );

  const authorityLocations = filteredLocations.filter(
    (location) => location.category === "authority"
  );

  const hasWaterCentres = databaseLocations.some(
    (location) => location.category === "water"
  );

  const waterTotal = databaseLocations.filter(
    isWaterLocation
  ).length;

  const authorityTotal = databaseLocations.filter(
    (location) => location.category === "authority"
  ).length;

  function selectCategory(category) {
    setSelectedCategory(category);
    setExpandedId(null);
  }

  function resetFilters() {
    setSearchQuery("");
    setSelectedCategory("all");
    setExpandedId(null);
  }

  function renderCards(items) {
    return (
      <div className="grid md:grid-cols-2 gap-5">
        {items.map((location) => (
          <LocationCard
            key={location.id}
            location={location}
            expanded={expandedId === location.id}
            onToggle={() =>
              setExpandedId((current) =>
                current === location.id
                  ? null
                  : location.id
              )
            }
          />
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kwift-cream">

      {/* Header */}
      <header className="bg-kwift-black text-white px-6 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4">

          <div>
            <h1 className="text-2xl font-bold">
              KWIFT<span className="text-kwift-yellow">.</span>
            </h1>

            <p className="text-sm text-gray-300">
              Authorities Locator
            </p>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="bg-kwift-yellow text-kwift-black px-5 py-2 rounded-lg font-semibold cursor-pointer"
          >
            Back to Dashboard
          </button>

        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">

        {/* Welcome Section */}
        <section className="mb-8">

          <p className="text-kwift-grey text-sm">
            Welcome, {user?.full_name || "User"}
          </p>

          <h2 className="text-3xl font-bold mt-2">
            Find Clean Water &amp; Authorities
          </h2>

          <p className="text-kwift-grey mt-3">
            Locate water distribution centres, water supply
            providers and local authorities in Kuching,
            Sarawak during floods and water disruptions.
          </p>

        </section>

        <EmergencyHotline />

        {/* Information Notice */}
        <div className="bg-yellow-50 border border-kwift-yellow rounded-xl p-4 mb-8 text-sm">
          Location information is maintained by KWIFT administrators.
          Please confirm current availability before travelling.
          This information is not updated in real time.
        </div>

        {/* Location Categories */}
        <section className="mb-10">

          <div className="flex justify-between items-center gap-3 mb-4">

            <h3 className="text-lg font-bold">
              Location Categories
            </h3>

            <button
              type="button"
              aria-pressed={selectedCategory === "all"}
              onClick={() => selectCategory("all")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold border border-kwift-border cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-kwift-yellow"
                  : "bg-white"
              }`}
            >
              All Locations
            </button>

          </div>

          <div className="grid md:grid-cols-2 gap-6">

            <button
              type="button"
              aria-pressed={selectedCategory === "water"}
              onClick={() => selectCategory("water")}
              className={`text-left rounded-xl p-6 border cursor-pointer transition-all hover:shadow-md ${
                selectedCategory === "water"
                  ? "bg-yellow-50 border-kwift-yellow ring-1 ring-kwift-yellow"
                  : "bg-white border-kwift-border"
              }`}
            >
              <span className="block text-4xl">
                {"\uD83D\uDCA7"}
              </span>

              <span className="block text-xl font-bold mt-4">
                Water Access &amp; Supply
              </span>

              <span className="block text-sm text-kwift-grey mt-3">
                Find water distribution centres, water supply
                providers and their contact information.
              </span>

              {!loading && !error && (
                <span className="block text-xs font-semibold text-teal-700 mt-3">
                  {waterTotal} locations listed
                </span>
              )}

            </button>

            <button
              type="button"
              aria-pressed={selectedCategory === "authority"}
              onClick={() => selectCategory("authority")}
              className={`text-left rounded-xl p-6 border cursor-pointer transition-all hover:shadow-md ${
                selectedCategory === "authority"
                  ? "bg-yellow-50 border-kwift-yellow ring-1 ring-kwift-yellow"
                  : "bg-white border-kwift-border"
              }`}
            >
              <span className="block text-4xl">
                {"\uD83C\uDFE2"}
              </span>

              <span className="block text-xl font-bold mt-4">
                Local Authorities
              </span>

              <span className="block text-sm text-kwift-grey mt-3">
                Locate government agencies and access
                their contact information.
              </span>

              {!loading && !error && (
                <span className="block text-xs font-semibold text-red-700 mt-3">
                  {authorityTotal} locations listed
                </span>
              )}

            </button>

          </div>

        </section>

        {/* Loading State */}
        {loading && (
          <div
            role="status"
            className="bg-white border border-kwift-border rounded-xl p-8 mb-6 text-center"
          >
            <p className="font-semibold">
              Loading locations...
            </p>

            <p className="text-sm text-kwift-grey mt-2">
              Retrieving location information from KWIFT.
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-6 mb-6"
          >
            <h4 className="font-bold">
              Unable to load locations
            </h4>

            <p className="text-sm mt-2">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="bg-kwift-red text-white px-5 py-2 rounded-lg font-semibold mt-4 cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && (
          <>

            {/* Interactive Map */}
            <AuthoritiesMap
              locations={filteredLocations}
            />

            {/* Search Section */}
            <section className="mb-8">

              <label
                htmlFor="location-search"
                className="block text-sm font-semibold mb-2"
              >
                Search Locations
              </label>

              <div className="relative">

                <span className="absolute left-4 top-1/2 -translate-y-1/2">
                  {"\uD83D\uDD0D"}
                </span>

                <input
                  id="location-search"
                  type="text"
                  placeholder="Search by name, area or address..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setExpandedId(null);
                  }}
                  className="w-full bg-white border border-kwift-border rounded-xl pl-12 pr-20 py-4 focus:outline-none focus:ring-2 focus:ring-kwift-yellow"
                />

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-kwift-red font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                )}

              </div>

              <p className="text-xs text-kwift-grey mt-2">
                Optional: refine your selected category by
                entering a location name or area.
              </p>

            </section>

            {/* Location Results */}
            <section className="mb-10">

              <div className="flex justify-between items-center gap-3 mb-5">

                <h3 className="text-xl font-bold">
                  Location Results
                </h3>

                <p
                  className="text-sm text-kwift-grey"
                  aria-live="polite"
                >
                  {filteredLocations.length}{" "}
                  {filteredLocations.length === 1
                    ? "location"
                    : "locations"} found
                </p>

              </div>

              {/* Water Availability Notice */}
              {!query &&
                selectedCategory !== "authority" &&
                !hasWaterCentres && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-4 mb-6 text-sm">
                    No water distribution centres are currently
                    listed in KWIFT. Contact water supply providers
                    for confirmed water collection arrangements.
                  </div>
                )}

              {/* Empty Results */}
              {filteredLocations.length === 0 ? (
                <div className="bg-white border border-kwift-border rounded-xl p-10 text-center">

                  <div className="text-4xl mb-4">
                    {"\uD83D\uDD0D"}
                  </div>

                  <h4 className="font-bold">
                    No matching locations found
                  </h4>

                  <p className="text-sm text-kwift-grey mt-2">
                    Try another keyword or select a
                    different location category.
                  </p>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="bg-kwift-yellow px-5 py-2 rounded-lg font-semibold mt-4 cursor-pointer"
                  >
                    Reset Filters
                  </button>

                </div>

              ) : query ? (

                /* Keyword Search Results */
                renderCards(filteredLocations)

              ) : (

                /* Default Grouped Results */
                <div className="space-y-8">

                  {waterLocations.length > 0 && (
                    <section>

                      <h4 className="text-lg font-bold mb-4 text-teal-700">
                        Water Access &amp; Supply
                        {" "}({waterLocations.length})
                      </h4>

                      {renderCards(waterLocations)}

                    </section>
                  )}

                  {authorityLocations.length > 0 && (
                    <section>

                      <h4 className="text-lg font-bold mb-4 text-red-700">
                        Local Authorities
                        {" "}({authorityLocations.length})
                      </h4>

                      {renderCards(authorityLocations)}

                    </section>
                  )}

                </div>

              )}

            </section>

          </>
        )}

        {/* Feedback and Information Request */}
        <AuthoritiesFeedback />

        {/* Footer */}
        <footer className="text-center text-xs text-kwift-grey mt-16 pb-6">
          &copy; 2026 KWIFT | Sarawak, Malaysia
        </footer>

      </main>

    </div>
  );
}

export default AuthoritiesLocator;
