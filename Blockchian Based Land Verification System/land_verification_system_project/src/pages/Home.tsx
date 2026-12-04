import { Link } from "react-router-dom";
import { ShieldCheck, LogIn, UserPlus, Building2 } from "lucide-react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Official TrueLand Portal
          </div>

          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
            Land records, verification, and access in one place.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
            Use the portal to register or log in as a user or admin. Users manage
            their own land requests. Admins manage approvals and verification.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <Link
              to="/login"
              className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-6 transition hover:bg-white"
            >
              <div>
                <p className="text-sm font-medium text-slate-500">Existing account</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900">Login</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Enter as user or admin.
                </p>
              </div>
              <div className="rounded-2xl bg-slate-900 p-3 text-white">
                <LogIn className="h-6 w-6" />
              </div>
            </Link>

            <Link
              to="/register"
              className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-6 transition hover:bg-white"
            >
              <div>
                <p className="text-sm font-medium text-slate-500">New account</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900">Register</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Create a user account to submit land requests.
                </p>
              </div>
              <div className="rounded-2xl bg-slate-900 p-3 text-white">
                <UserPlus className="h-6 w-6" />
              </div>
            </Link>
          </div>

          <div className="mt-5 flex justify-end">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-slate-500 hover:bg-slate-50"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Login
            </Link>
          </div>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-900 p-3 text-white">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
                  User Flow
                </p>
                <h3 className="text-xl font-semibold">User Dashboard</h3>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Users can view only their own records, upload land documents, and
              track status.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-900 p-3 text-white">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
                  Admin Flow
                </p>
                <h3 className="text-xl font-semibold">Admin Dashboard</h3>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Admins can see all requests, approve or reject records, and manage
              verification.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}