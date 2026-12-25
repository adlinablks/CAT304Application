
import { useState, useEffect, useRef } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import API_BASE_URL from "../config/api.js";

const API_URL = `${API_BASE_URL}/api/infrastructure`;
const KUCHING = [1.5533, 110.3592];

// Map marker icon
const locationIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41]
});

// Extract location name
function getLocationName(properties = {}) {
  return (
    properties.name ||
    properties.street ||
    properties.district ||
    properties.city ||
    properties.county ||
    "Selected Location"
  );
}

// Format readable address
function formatAddress(properties = {}) {
  const address = [
    properties.housenumber,
    properties.street,
    properties.district,
    properties.city,
    properties.county,
    properties.state,
    properties.postcode,
    properties.country
  ];

  return [...new Set(address.filter(Boolean))].join(", ");
}

// Detect map clicks
function MapClickHandler({ onSelectLocation }) {
  useMapEvents({
    click(event) {
      onSelectLocation(
        event.latlng.lat,
        event.latlng.lng
      );
    }
  });

  return null;
}

// Move map to selected location
function MapController({ location }) {
  const map = useMap();

  const latitude = location?.latitude;
  const longitude = location?.longitude;

  useEffect(() => {
    if (latitude != null && longitude != null) {
      map.setView(
        [latitude, longitude],
        Math.max(map.getZoom(), 16)
      );
    }
  }, [latitude, longitude, map]);

  return null;
}

function LocationPicker({ location, onLocationChange }) {

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [error, setError] = useState("");

  const requestId = useRef(0);

  // Reverse geocoding through Flask backend
  async function selectLocation(latitude, longitude) {

    const currentRequest = ++requestId.current;

    setError("");
    setSearchResults([]);
    setLoadingAddress(true);

    // Preserve exact selected coordinates
    onLocationChange({
      latitude,
      longitude,
      name: "",
      address: ""
    });

    try {

      const params = new URLSearchParams({
        lat: latitude,
        lon: longitude
      });

      const response = await fetch(
        `${API_URL}/geocode/reverse?${params}`,
        {
          method: "GET",
          credentials: "include"
        }
      );

      if (!response.ok) {
        throw new Error("Address lookup failed");
      }

      const data = await response.json();
      const result = data.features?.[0];

      if (currentRequest !== requestId.current) return;

      if (result) {

        onLocationChange({
          latitude,
          longitude,
          name: getLocationName(result.properties),
          address: formatAddress(result.properties)
        });

      } else {

        setError(
          "Location name unavailable. Coordinates are still selected."
        );

      }

    } catch {

      if (currentRequest === requestId.current) {
        setError(
          "Unable to retrieve address. You can still use the selected coordinates."
        );
      }

    } finally {

      if (currentRequest === requestId.current) {
        setLoadingAddress(false);
      }

    }
  }

  // Forward geocoding through Flask backend
  async function searchLocation() {

    if (!searchQuery.trim()) {
      setError("Please enter a location name.");
      return;
    }

    if (searching) return;

    setError("");
    setSearching(true);
    setSearchResults([]);

    try {

      const params = new URLSearchParams({
        q: searchQuery.trim()
      });

      const response = await fetch(
        `${API_URL}/geocode/search?${params}`,
        {
          method: "GET",
          credentials: "include"
        }
      );

      if (!response.ok) {
        throw new Error("Search failed");
      }

      const data = await response.json();

      setSearchResults(data.features || []);

      if (!data.features?.length) {
        setError("No matching locations found.");
      }

    } catch {

      setError(
        "Unable to search locations. Please try again."
      );

    } finally {

      setSearching(false);

    }
  }

  // Select search result
  function selectSearchResult(result) {

    requestId.current += 1;

    const [longitude, latitude] =
      result.geometry.coordinates;

    const name = getLocationName(result.properties);
    const address = formatAddress(result.properties);

    onLocationChange({
      latitude,
      longitude,
      name,
      address
    });

    setSearchQuery(name);
    setSearchResults([]);
    setLoadingAddress(false);
    setError("");
  }

  // Current GPS location
  function getCurrentLocation() {

    setError("");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported.");
      return;
    }

    setLocating(true);

    const currentRequest = ++requestId.current;
    setLoadingAddress(false);

    navigator.geolocation.getCurrentPosition(

      (position) => {

        setLocating(false);

        if (currentRequest !== requestId.current) return;

        selectLocation(
          position.coords.latitude,
          position.coords.longitude
        );

      },

      () => {

        setLocating(false);

        if (currentRequest !== requestId.current) return;

        setError(
          "Unable to access your current location. Please select a location manually."
        );

      },

      {
        enableHighAccuracy: true,
        timeout: 10000
      }
    );
  }

  return (

    <div className="space-y-3">

      {/* Location Search */}
      <div className="flex gap-2">

        <input
          type="text"
          value={searchQuery}
          aria-label="Search location"
          onChange={(event) =>
            setSearchQuery(event.target.value)
          }
          onKeyDown={(event) => {

            if (event.key === "Enter") {
              event.preventDefault();
              searchLocation();
            }

          }}
          placeholder="Search location..."
          className="min-w-0 flex-1 border border-kwift-border rounded-lg p-3"
        />

        <button
          type="button"
          onClick={searchLocation}
          disabled={searching}
          className="bg-kwift-yellow text-kwift-black font-semibold px-5 rounded-lg cursor-pointer disabled:opacity-50"
        >

          {searching ? "Searching..." : "Search"}

        </button>

      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (

        <div className="border border-kwift-border rounded-lg overflow-hidden">

          {searchResults.map((result, index) => (

            <button
              key={index}
              type="button"
              onClick={() => selectSearchResult(result)}
              className="block w-full text-left p-3 border-b border-kwift-border last:border-b-0 hover:bg-kwift-cream cursor-pointer"
            >

              <p className="text-sm font-semibold">
                {getLocationName(result.properties)}
              </p>

              <p className="text-xs text-kwift-grey mt-1">
                {formatAddress(result.properties)}
              </p>

            </button>

          ))}

        </div>

      )}

      <p className="text-sm text-kwift-grey">
        Search or tap the map to select a location.
      </p>

      {/* Interactive Map */}
      <MapContainer
        center={KUCHING}
        zoom={13}
        style={{
          height: "300px",
          width: "100%",
          borderRadius: "8px",
          zIndex: 0
        }}
      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler
          onSelectLocation={selectLocation}
        />

        <MapController location={location} />

        {location && (

          <Marker
            position={[
              location.latitude,
              location.longitude
            ]}
            icon={locationIcon}
          />

        )}

      </MapContainer>

      {/* Current Location Button */}
      <button
        type="button"
        onClick={getCurrentLocation}
        disabled={locating}
        className="w-full border border-kwift-border rounded-lg p-3 font-medium cursor-pointer disabled:opacity-50"
      >

        {locating
          ? "Getting location..."
          : "📍 Use My Current Location"}

      </button>

      {/* Selected Location */}
      {location && (

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">

          <p className="text-sm font-semibold text-green-700">
            ✓ Location selected
          </p>

          {loadingAddress ? (

            <p className="text-sm text-kwift-grey mt-2">
              Finding location name...
            </p>

          ) : (

            <>

              <p className="font-semibold mt-2">
                {location.name || "Selected Location"}
              </p>

              <p className="text-sm text-kwift-grey mt-1">
                {location.address || "Address unavailable"}
              </p>

            </>

          )}

          <div className="mt-3 text-xs text-kwift-grey">

            <p>
              Latitude: {location.latitude.toFixed(6)}
            </p>

            <p>
              Longitude: {location.longitude.toFixed(6)}
            </p>

          </div>

        </div>

      )}

      {/* Error Message */}
      {error && (

        <p role="alert" className="text-sm text-kwift-red">
          {error}
        </p>

      )}

      <p className="text-xs text-kwift-grey">
        Location search powered by{" "}
        <a
          href="https://photon.komoot.io/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Photon
        </a>
        {" · "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
        >
          OpenStreetMap
        </a>
      </p>

    </div>
  );
}

export default LocationPicker;
