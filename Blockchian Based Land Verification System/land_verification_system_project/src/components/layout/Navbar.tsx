import { Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, Upload, ShieldCheck, HelpCircle, LogOut, Home } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Navbar() {
  const navigate = useNavigate();
  const { userRole, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="border-b border-[rgba(13,45,79,0.10)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 overflow-x-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          <Link
            to="/verify"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
          >
            <ShieldCheck className="h-4 w-4" />
            Verify Record
          </Link>

          {!userRole ? (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <Upload className="h-4 w-4" />
                Register
              </Link>
            </>
          ) : userRole === "user" ? (
            <>
              <Link
                to="/user"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <LayoutDashboard className="h-4 w-4" />
                User Dashboard
              </Link>
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <Upload className="h-4 w-4" />
                Upload Land
              </Link>
              <Link
                to="/help"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <HelpCircle className="h-4 w-4" />
                Help
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Link>
              <Link
                to="/help"
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--gov-navy)]"
              >
                <HelpCircle className="h-4 w-4" />
                Help
              </Link>
            </>
          )}
        </div>

        {userRole ? (
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-[rgba(13,45,79,0.18)] bg-white px-3 py-2 text-sm font-medium text-[var(--gov-navy)]"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        ) : null}
      </div>
    </nav>
  );
}