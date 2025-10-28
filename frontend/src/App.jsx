import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginSignupPage from "./Auth/auth.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Dashboard from "./Dash/dashboard.jsx";
function App() {
  return (
    <Routes>
      <Route path="/auth" element={<LoginSignupPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/auth" replace />} />
    </Routes>
  );
}

export default App;
