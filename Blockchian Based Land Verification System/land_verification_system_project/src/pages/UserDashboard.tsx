import {
  FileUp,
  ClipboardList,
  ShieldCheck,
  Clock3,
  UserRound,
  MapPinned,
  FileText,
  Bell,
  LogOut,
  Loader2,
  Search,
  Download,
  Settings2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { useAuth } from "../context/AuthContext";
import { getLandRecords } from "../services/landService";

type LandRecord = {
  id: number;
  record_id: string;
  owner_name: string;
  plot_number: string;
  survey_number?: string | null;
  description?: string | null;
  status: string;
  blockchain_hash?: string | null;
  created_by?: number | null;
};

function getUserInfoFromToken(): {
  userId: number | null;
  email: string | null;
  fullName: string | null;
} {
  const token = localStorage.getItem("token");
  if (!token) return { userId: null, email: null, fullName: null };

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return { userId: null, email: null, fullName: null };

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    const payload = JSON.parse(json) as {
      sub?: string;
      email?: string;
      full_name?: string;
    };

    const id = payload.sub ? Number(payload.sub) : NaN;
    return {
      userId: Number.isFinite(id) ? id : null,
      email: payload.email || null,
      fullName: payload.full_name || null,
    };
  } catch {
    return { userId: null, email: null, fullName: null };
  }
}

export default function UserDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [records, setRecords] = useState<LandRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const { userId, email, fullName } = useMemo(() => getUserInfoFromToken(), []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  useEffect(() => {
    const loadRecords = async () => {
      try {
        setLoading(true);
        const data = await getLandRecords();
        setRecords(data);
      } catch {
        setMessage("Failed to load land records.");
      } finally {
        setLoading(false);
      }
    };

    loadRecords();
  }, []);

  const myRecords = records.filter((record) => {
    if (userId === null) return false;
    return record.created_by === userId;
  });

  const totalRequests = myRecords.length;
  const pendingCount = myRecords.filter((r) => r.status === "pending" || r.status === "under_review").length;
  const approvedCount = myRecords.filter((r) => r.status === "approved").length;
  const rejectedCount = myRecords.filter((r) => r.status === "rejected").length;

  const summary = [
    { label: "My Requests", value: String(totalRequests).padStart(2, "0"), icon: ClipboardList },
    { label: "Pending", value: String(pendingCount).padStart(2, "0"), icon: Clock3 },
    { label: "Approved", value: String(approvedCount).padStart(2, "0"), icon: ShieldCheck },
    { label: "Rejected", value: String(rejectedCount).padStart(2, "0"), icon: Bell },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="mb-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
                User Dashboard
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">
                Welcome, {fullName || email || "User"}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Manage your land applications, uploaded documents, and verification status.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
              <Link
                to="/upload"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                Upload New Land Record
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {summary.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{item.label}</p>
                  <div className="rounded-2xl bg-slate-100 p-2 text-slate-700">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-bold">{item.value}</p>
              </div>
            );
          })}
        </section>

        {message ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
            {message}
          </div>
        ) : null}

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h3 className="text-lg font-semibold">My Land Records</h3>

            {loading ? (
              <div className="mt-8 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading records...
              </div>
            ) : userId === null ? (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                No user session found. Please login again.
              </div>
            ) : myRecords.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                No land records found for your account yet.
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Record ID</th>
                      <th className="px-4 py-3">Plot</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Blockchain</th>
                      <th className="px-4 py-3">Location</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myRecords.map((record) => (
                      <tr key={record.id} className="border-t border-slate-200">
                        <td className="px-4 py-3 font-medium">{record.record_id}</td>
                        <td className="px-4 py-3">{record.plot_number}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              record.status === "approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : record.status === "pending" || record.status === "under_review"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {record.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {record.blockchain_hash ? "Available" : "Not generated"}
                        </td>
                        <td className="px-4 py-3">
                          <Link to={`/land/${record.id}`} className="font-medium text-emerald-800 underline">
                            View map
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">User Info</h3>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-slate-900 p-3 text-white">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Logged in as</p>
                    <h4 className="font-semibold">{fullName || email || "User Account"}</h4>
                    <p className="text-sm text-slate-600">
                      User ID: {userId ?? "Unknown"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Quick Actions</h3>
              <div className="mt-4 space-y-3">
                <Link
                  to="/upload"
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <FileUp className="h-4 w-4" />
                  Upload New Land Record
                </Link>
                <Link
                  to="/history"
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <Clock3 className="h-4 w-4" />
                  Verification History
                </Link>
                <Link
                  to="/history?search="
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <Search className="h-4 w-4" />
                  Search Land Records
                </Link>
                <Link
                  to="/history?status=approved"
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <Download className="h-4 w-4" />
                  Download Certificates
                </Link>
                <Link
                  to="/history?view=map"
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <MapPinned className="h-4 w-4" />
                  My Properties Map
                </Link>
                <Link
                  to="/history#notifications"
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <Bell className="h-4 w-4" />
                  Notifications
                </Link>
                <Link
                  to="/profile"
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <Settings2 className="h-4 w-4" />
                  Profile Settings
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm">
              <p className="text-sm text-slate-300">Your dashboard is private.</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                This view shows only the records created under your account.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}