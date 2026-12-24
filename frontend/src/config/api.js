
// Use the local Flask backend during development.
// In production, use the same-origin Vercel API rewrite.
const API_BASE_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "";

export default API_BASE_URL;
