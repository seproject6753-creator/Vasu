import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute() {
  const { token } = useAuth();
  if (!token) return <Navigate to="/auth" replace />;
  return <Outlet />;
}
