import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, User, Lock, Building2 } from "lucide-react";
import { useState } from "react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { loginUser } from "../services/authService";
import { useAuth } from "../context/AuthContext";

function getRoleFromToken(token: string): "user" | "admin" | null {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    const payload = JSON.parse(json) as { role?: string };

    if (payload.role === "admin" || payload.role === "user") {
      return payload.role;
    }

    return null;
  } catch {
    return null;
  }
}

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const res = await loginUser(email, password);
      const role = getRoleFromToken(res.access_token) || "user";

      localStorage.setItem("token", res.access_token);
      localStorage.setItem("role", role);
      login(role);

      navigate(role === "admin" ? "/admin" : "/user");
    } catch {
      setError("Invalid email or password");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Secure portal access
            </div>

            <h2 className="mt-4 text-3xl font-bold tracking-tight">
              Login to TrueLand Portal
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Access your dashboard to upload documents, track status, or manage records.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <User className="h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <Lock className="h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {error ? <p className="text-sm text-rose-600">{error}</p> : null}

              <button
                type="submit"
                className="w-full rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white"
              >
                Login
              </button>
            </form>

            <p className="mt-6 text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link to="/register" className="font-medium text-slate-900">
                Register here
              </Link>
            </p>
          </section>

          <aside className="rounded-3xl border border-slate-200 bg-slate-900 p-8 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-3">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-slate-300">Official Access</p>
                <h3 className="text-xl font-semibold">Government-style portal</h3>
              </div>
            </div>

            <div className="mt-8 space-y-4">
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-sm font-medium">User Dashboard</p>
                <p className="mt-1 text-sm text-slate-300">
                  Upload land papers and track request status.
                </p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-sm font-medium">Admin Dashboard</p>
                <p className="mt-1 text-sm text-slate-300">
                  Verify requests, approve records, and view blockchain proof.
                </p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-sm font-medium">Secure Verification</p>
                <p className="mt-1 text-sm text-slate-300">
                  Controlled access with official record workflow.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}