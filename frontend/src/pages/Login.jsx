import API_BASE_URL from "../config/api.js";

import { useState } from "react";

const API_URL = `${API_BASE_URL}/api/auth`;

function Login({ onRegisterClick, onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          email: email,
          password: password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      onLoginSuccess(data.user);

    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-kwift-cream flex items-center justify-center p-6">

      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-kwift-black">
            KWIFT<span className="text-kwift-yellow">.</span>
          </h1>

          <p className="text-sm text-kwift-grey mt-2">
            Kuching Water Infrastructure & Flood Tracking
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white border border-kwift-border rounded-2xl p-8 shadow-sm">

          <h2 className="text-2xl font-bold text-kwift-black">
            Welcome Back
          </h2>

          <p className="text-sm text-kwift-grey mt-2 mb-8">
            Sign in to access your KWIFT account.
          </p>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 text-kwift-red p-3 rounded-lg mb-5 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>

            {/* Email */}
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full border border-kwift-border rounded-lg px-4 py-3 outline-none focus:border-kwift-yellow"
              />
            </div>

            {/* Password */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">
                Password
              </label>

              <div className="flex border border-kwift-border rounded-lg overflow-hidden focus-within:border-kwift-yellow">

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-kwift-yellow text-kwift-black font-semibold py-3 rounded-lg hover:brightness-95 transition disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Login"}
            </button>

          </form>

          {/* Register Link */}
          <p className="text-center text-sm text-kwift-grey mt-6">
            Don't have an account?

            <button
              type="button"
              onClick={onRegisterClick}
              className="text-kwift-red font-semibold ml-1 hover:underline"
            >
              Register here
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

export default Login;
