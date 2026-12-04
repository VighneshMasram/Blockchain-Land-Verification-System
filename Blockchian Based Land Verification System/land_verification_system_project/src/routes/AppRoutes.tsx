import { Routes, Route, Navigate } from "react-router-dom";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import UserDashboard from "../pages/UserDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import AdminDocuments from "../pages/AdminDocuments";
import UploadLand from "../pages/UploadLand";
import LandDetails from "../pages/LandDetails";
import HelpContact from "../pages/HelpContact";
import VerificationHistory from "../pages/VerificationHistory";
import ProfileSettings from "../pages/ProfileSettings";
import PublicVerification from "../pages/PublicVerification";
import ProtectedRoute from "../components/common/ProtectedRoute";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify" element={<PublicVerification />} />
      <Route path="/verify/:recordId" element={<PublicVerification />} />

      <Route
        path="/user"
        element={
          <ProtectedRoute allowedRole="user">
            <UserDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/documents"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminDocuments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/upload"
        element={
          <ProtectedRoute allowedRole="user">
            <UploadLand />
          </ProtectedRoute>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedRoute allowedRole="user">
            <VerificationHistory />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRole="user">
            <ProfileSettings />
          </ProtectedRoute>
        }
      />

      <Route
        path="/land/:id"
        element={
          <ProtectedRoute>
            <LandDetails />
          </ProtectedRoute>
        }
      />

      <Route path="/help" element={<HelpContact />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}