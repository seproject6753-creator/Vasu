// Centralized API helper for backend integration
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.message || `Request failed: ${res.status}`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  sendOtp: (email) => request("/send-otp", { method: "POST", body: JSON.stringify({ email }) }),
  verifyOtp: ({ email, otp }) => request("/verify-otp", { method: "POST", body: JSON.stringify({ email, otp }) }),
  register: ({ name, email, password, phone }) =>
    request("/register", { method: "POST", body: JSON.stringify({ name, email, password, phone }) }),
  login: ({ email, password }) => request("/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  resetPassword: ({ email, otp, password }) =>
    request("/reset-password", { method: "POST", body: JSON.stringify({ email, otp, password }) }),
  me: (authHeader) => request("/me", { method: "GET", headers: authHeader }),
  updateMe: ({ name }, authHeader) => request("/me", { method: "PUT", body: JSON.stringify({ name }), headers: authHeader }),
};

export default api;
