import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const KUCHING = [1.5533, 110.3592];

const categories = {
  water: {
    label: "Water Distribution Centre",
    color: "#2563EB",
  },
  water_provider: {
    label: "Water Supply Provider",
    color: "#0891B2",
  },
  authority: {
    label: "Local Authority",
    color: "#C62828",
  },
};

function getCoordinates(location) {
  if (
    location.latitude == null ||
    location.longitude == null ||
    String(location.latitude).trim() === "" ||
    String(location.longitude).trim() === ""
  ) {
    return null;
  }

  const lat = Number(location.latitude);
  const lng = Number(location.longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return [lat, lng];
}

function canNavigate(location) {
  if (location.category === "water") {
    return ["Available", "Limited"].includes(location.status);
  }

  return (
    ["authority", "water_provider"].includes(location.category) &&
    location.status !== "Unavailable"
  );
}

function getDirections(location) {
  return (
    "https://www.google.com/maps/dir/?api=1&destination=" +
    encodeURIComponent(location.coordinates.join(","))
  );
}

function FitLocations({ coordinateKey }) {
  const map = useMap();

  useEffect(() => {
    const points = JSON.parse(coordinateKey);

    if (points.length === 0) {
      map.setView(KUCHING, 12);
    } else if (points.length === 1) {
      map.setView(points[0], 15);
    } else {
      map.fitBounds(L.latLngBounds(points), {
        padding: [35, 35],
        maxZoom: 15,
      });
    }
  }, [map, coordinateKey]);

  return null;
}

function LocationNotice({ location }) {
  if (location.category === "water_provider") {
    return (
      <p className="text-xs text-teal-700">
        Provider office only. Contact the provider for
        confirmed water collection arrangements.
      </p>
    );
  }

  return (
    <p className="text-xs">
      Confirm current availability before travelling.
    </p>
  );
}

function DirectionsLink({ location }) {
  if (!canNavigate(location)) return null;

  return (
    <a
      href={getDirections(location)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block font-semibold mt-2"
    >
      {location.category === "water"
        ? "Get Directions"
        : "Directions to Office"}
    </a>
  );
}

function AuthoritiesMap({ locations = [] }) {
  const [userPosition, setUserPosition] = useState(null);
  const [message, setMessage] = useState("");
  const [locating, setLocating] = useState(false);

  const mappedLocations = locations.flatMap((location) => {
    const coordinates = getCoordinates(location);

    return coordinates && categories[location.category]
      ? [{ ...location, coordinates }]
      : [];
  });

  const groups = new Map();

  mappedLocations.forEach((location) => {
    const key = location.coordinates.join(",");

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(location);
  });

  const markerGroups = [...groups.entries()];

  const coordinateKey = JSON.stringify(
    markerGroups.map(([, group]) => group[0].coordinates)
  );

  const eligibleLocations = mappedLocations.filter(canNavigate);

  const nearest = userPosition
    ? eligibleLocations
        .map((location) => ({
          ...location,
          distance: L.latLng(userPosition).distanceTo(
            L.latLng(location.coordinates)
          ),
        }))
        .sort((a, b) => a.distance - b.distance)[0]
    : null;

  function findNearest() {
    if (!eligibleLocations.length) return;

    if (!navigator.geolocation) {
      setMessage("Geolocation is not supported.");
      return;
    }

    setUserPosition(null);
    setLocating(true);
    setMessage("Finding your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserPosition([
          position.coords.latitude,
          position.coords.longitude,
        ]);

        setMessage("");
        setLocating(false);
      },
      () => {
        setMessage(
          "Unable to access your location. Check browser permissions."
        );
        setLocating(false);
      },
      {
        timeout: 10000,
        enableHighAccuracy: true,
      }
    );
  }

  return (
    <section className="mb-10">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <h3 className="text-xl font-bold">
          Interactive Map
        </h3>

        <button
          type="button"
          onClick={findNearest}
          disabled={locating || eligibleLocations.length === 0}
          className="bg-kwift-yellow px-4 py-2 rounded-lg font-semibold cursor-pointer disabled:opacity-50"
        >
          {locating
            ? "Finding location..."
            : "Find Nearest Location"}
        </button>
      </div>

      <p className="text-sm text-kwift-grey mb-3">
        Explore water distribution centres, water supply
        providers and local authorities recorded in KWIFT.
      </p>

      {message && (
        <p role="status" className="text-sm mb-3">
          {message}
        </p>
      )}

      {nearest && (
        <div className="bg-yellow-50 border border-kwift-yellow rounded-xl p-5 mb-4">
          <p className="text-xs font-semibold uppercase">
            Nearest matching {categories[nearest.category].label}
          </p>

          <h4 className="text-lg font-bold mt-2">
            {nearest.name}
          </h4>

          <p className="text-sm mt-2">
            {nearest.address}
          </p>

          <p className="text-sm mt-2">
            {(nearest.distance / 1000).toFixed(2)} km away
            (straight-line distance)
          </p>

          <p className="text-sm mt-2">
            Availability: {nearest.status || "Not verified"}
          </p>

          <LocationNotice location={nearest} />
          <DirectionsLink location={nearest} />
        </div>
      )}

      {eligibleLocations.length === 0 && (
        <p className="text-sm text-kwift-grey mb-3">
          No eligible locations with coordinates match
          your selection.
        </p>
      )}

      <div className="rounded-xl overflow-hidden border border-kwift-border">
        <MapContainer
          center={KUCHING}
          zoom={12}
          scrollWheelZoom={false}
          style={{ height: "400px", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitLocations coordinateKey={coordinateKey} />

          {markerGroups.map(([key, group]) => {
            const first = group[0];

            const mixed =
              new Set(group.map((item) => item.category)).size > 1;

            const color = mixed
              ? "#7C3AED"
              : categories[first.category].color;

            return (
              <CircleMarker
                key={key}
                center={first.coordinates}
                radius={group.length > 1 ? 13 : 10}
                pathOptions={{
                  color: "#FFFFFF",
                  weight: 2,
                  fillColor: color,
                  fillOpacity: 0.95,
                }}
              >
                <Popup maxWidth={340} maxHeight={240}>
                  {group.length > 1 && (
                    <strong>
                      {group.length} locations at this position
                    </strong>
                  )}

                  {group.map((location) => (
                    <div
                      key={location.id}
                      className="border-b border-gray-200 pb-3 mb-3"
                    >
                      <p
                        style={{
                          color: categories[location.category].color,
                        }}
                      >
                        {categories[location.category].label}
                      </p>

                      <strong>{location.name}</strong>

                      <p>{location.address}</p>

                      <p>
                        Operating hours: {location.hours || "Unknown"}
                      </p>

                      <p>
                        Contact: {location.contact || "Unknown"}
                      </p>

                      <p>
                        Availability: {location.status || "Not verified"}
                      </p>

                      <LocationNotice location={location} />
                      <DirectionsLink location={location} />
                    </div>
                  ))}
                </Popup>
              </CircleMarker>
            );
          })}

          {userPosition && (
            <CircleMarker
              center={userPosition}
              radius={8}
              pathOptions={{
                color: "#FFFFFF",
                weight: 2,
                fillColor: "#16A34A",
                fillOpacity: 1,
              }}
            >
              <Popup>Your Current Location</Popup>
            </CircleMarker>
          )}
        </MapContainer>
      </div>

      <p className="text-sm text-kwift-grey mt-3">
        {mappedLocations.length} of {locations.length} matching
        locations shown on map.

        {mappedLocations.length < locations.length &&
          " Some locations have no valid coordinates."}
      </p>

      <div className="flex flex-wrap gap-5 mt-4 text-sm">
        {Object.entries(categories).map(([key, category]) => (
          <span key={key} style={{ color: category.color }}>
            &#9679; {category.label}
          </span>
        ))}

        <span style={{ color: "#7C3AED" }}>
          &#9679; Shared location (mixed categories)
        </span>

        <span className="text-green-600">
          &#9679; Your Location
        </span>
      </div>

      <p className="text-xs text-kwift-grey mt-4">
        Map coordinates may be approximate.
        Provider offices are not confirmed water collection centres.
        Confirm current availability before travelling.
        Directions do not account for live flood conditions
        or road closures.
      </p>
    </section>
  );
}

export default AuthoritiesMap;
