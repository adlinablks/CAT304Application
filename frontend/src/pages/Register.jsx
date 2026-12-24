import API_BASE_URL from "../config/api.js";

import { useState } from "react";

const API_URL = `${API_BASE_URL}/api/auth`;

function Register({ onLoginClick }) {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    role: "general_user",
    password: "",
    confirm_password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  }

  async function handleRegister(e) {
    e.preventDefault();

    setMessage("");
    setError("");

    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setMessage("Registration successful! You can now log in.");

      setFormData({
        full_name: "",
        email: "",
        phone: "",
        role: "general_user",
        password: "",
        confirm_password: ""
      });

      setTimeout(() => {
        onLoginClick();
      }, 2000);

    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-kwift-cream flex items-center justify-center p-6">
      <div className="w-full max-w-lg">

        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-kwift-black">
            KWIFT<span className="text-kwift-yellow">.</span>
          </h1>

          <p className="text-sm text-kwift-grey mt-2">
            Kuching Water Infrastructure & Flood Tracking
          </p>
        </div>

        {/* Registration Card */}
        <div className="bg-white border border-kwift-border rounded-2xl p-8 shadow-sm">

          <h2 className="text-2xl font-bold text-kwift-black">
            Create Account
          </h2>

          <p className="text-sm text-kwift-grey mt-2 mb-6">
            Join KWIFT and help build a safer Sarawak.
          </p>

          {/* Success Message */}
          {message && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-5 text-sm">
              {message}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 text-kwift-red p-3 rounded-lg mb-5 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister}>

            {/* Full Name */}
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Full Name
              </label>

              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                className="w-full border border-kwift-border rounded-lg px-4 py-3 outline-none focus:border-kwift-yellow"
              />
            </div>

            {/* Email */}
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
                className="w-full border border-kwift-border rounded-lg px-4 py-3 outline-none focus:border-kwift-yellow"
              />
            </div>

            {/* Phone */}
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
                required
                className="w-full border border-kwift-border rounded-lg px-4 py-3 outline-none focus:border-kwift-yellow"
              />
            </div>

            {/* Account Type */}
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Account Type
              </label>

              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full border border-kwift-border rounded-lg px-4 py-3 bg-white outline-none focus:border-kwift-yellow"
              >
                <option value="general_user">General User</option>
                <option value="volunteer">Volunteer</option>
              </select>
            </div>

            {/* Password */}
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Password
              </label>

              <div className="flex border border-kwift-border rounded-lg overflow-hidden focus-within:border-kwift-yellow">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  minLength={8}
                  required
                  className="w-full px-4 py-3 outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-4 text-sm text-kwift-grey"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">
                Confirm Password
              </label>

              <input
                type="password"
                name="confirm_password"
                value={formData.confirm_password}
                onChange={handleChange}
                placeholder="Confirm your password"
                minLength={8}
                required
                className="w-full border border-kwift-border rounded-lg px-4 py-3 outline-none focus:border-kwift-yellow"
              />
            </div>

            {/* Register Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-kwift-yellow text-kwift-black font-semibold py-3 rounded-lg hover:brightness-95 transition disabled:opacity-50"
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>

          </form>

          {/* Login Link */}
          <p className="text-center text-sm text-kwift-grey mt-6">
            Already have an account?

            <button
              type="button"
              onClick={onLoginClick}
              className="text-kwift-red font-semibold ml-1 hover:underline"
            >
              Login here
            </button>
          </p>

        </div>

        <p className="text-center text-xs text-kwift-grey mt-8">
          © 2026 KWIFT | Sarawak, Malaysia
        </p>

      </div>
    </div>
  );
}

export default Register;
