import {
  ShieldCheck,
  Users,
  ClipboardList,
  Clock3,
  Database,
  FileSearch,
  CheckCircle2,
  XCircle,
  Blocks,
  Bell,
  LogOut,
  Loader2,
  UserRound,
  Search,
  Download,
  RefreshCw,
  FileDown,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { useAuth } from "../context/AuthContext";
import {
  getLandAnomalies,
  getLandRecordHistory,
  getLandRecords,
  updateLandStatus,
} from "../services/landService";
import { API_BASE_URL } from "../services/api";
import { anchorRecord } from "../services/blockchainService";
import LandLocationMap from "../components/common/LandLocationMap";

type LandRecord = {
  id: number;
  record_id: string;
  owner_name: string;
  plot_number: string;
  survey_number?: string | null;
  description?: string | null;
  land_map?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: string;
  blockchain_hash?: string | null;
  created_by?: number | null;
  qr_code_url?: string | null;
};

type HistoryEvent = {
  id: number;
  event_type: string;
  status: string;
  detail?: string | null;
  actor_name?: string | null;
  actor_role?: string | null;
  created_at?: string | null;
};

type RecordAnomaly = { record_id: string; warnings: string[] };

function getAdminInfoFromToken(): {
  adminId: number | null;
  email: string | null;
  fullName: string | null;
} {
  const token = localStorage.getItem("token");
  if (!token) return { adminId: null, email: null, fullName: null };

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return { adminId: null, email: null, fullName: null };

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    const payload = JSON.parse(json) as {
      sub?: string;
      email?: string;
      full_name?: string;
    };

    const id = payload.sub ? Number(payload.sub) : NaN;
    return {
      adminId: Number.isFinite(id) ? id : null,
      email: payload.email || null,
      fullName: payload.full_name || null,
    };
  } catch {
    return { adminId: null, email: null, fullName: null };
  }
}

function downloadTextFile(filename: string, content: string, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [records, setRecords] = useState<LandRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [mapRecordId, setMapRecordId] = useState<number | null>(null);
  const [historyByRecord, setHistoryByRecord] = useState<Record<number, HistoryEvent[]>>({});
  const [anomalies, setAnomalies] = useState<RecordAnomaly[]>([]);

  const searchRef = useRef<HTMLInputElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);

  const { adminId, email, fullName } = useMemo(() => getAdminInfoFromToken(), []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const loadRecords = async () => {
    try {
      setLoading(true);
      const data = await getLandRecords();
      setRecords(data);
      const anomalyData = await getLandAnomalies();
      setAnomalies(anomalyData);
    } catch {
      setMessage("Failed to load land records or anomaly warnings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;

    return records.filter((r) =>
      [
        r.record_id,
        r.owner_name,
        r.plot_number,
        r.survey_number || "",
        r.status,
        r.blockchain_hash || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [records, searchQuery]);

  const totalRequests = records.length;
  const pendingCount = records.filter((r) => r.status === "pending" || r.status === "under_review").length;
  const approvedCount = records.filter((r) => r.status === "approved").length;
  const rejectedCount = records.filter((r) => r.status === "rejected").length;

  const summary = [
    { label: "Total Requests", value: String(totalRequests).padStart(2, "0"), icon: ClipboardList },
    { label: "Pending Requests", value: String(pendingCount).padStart(2, "0"), icon: Clock3 },
    { label: "Approved Records", value: String(approvedCount).padStart(2, "0"), icon: CheckCircle2 },
    { label: "Rejected Records", value: String(rejectedCount).padStart(2, "0"), icon: XCircle },
  ];

  const handleApprove = async (record: LandRecord) => {
    try {
      const res = await anchorRecord({ record_id: record.record_id });
      setMessage(
        `Record approved successfully. Blockchain hash: ${res.transaction_hash}`
      );
      await loadRecords();
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Failed to approve and anchor record.");
    }
  };

  const handleReject = async (id: number) => {
    const rejectionReason = window.prompt("Enter the reason for rejecting this land record:");
    if (!rejectionReason?.trim()) return;

    try {
      await updateLandStatus(id, "rejected", rejectionReason.trim());
      setMessage("Record rejected successfully.");
      await loadRecords();
    } catch (err) {
      console.error(err);
      setMessage("Failed to reject record.");
    }
  };

  const handleStartReview = async (id: number) => {
    try {
      await updateLandStatus(id, "under_review");
      setMessage("Record marked as under review.");
      await loadRecords();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to start review.");
    }
  };

  const toggleRecordDetails = async (record: LandRecord) => {
    if (mapRecordId === record.id) {
      setMapRecordId(null);
      return;
    }

    setMapRecordId(record.id);
    try {
      const events = await getLandRecordHistory(record.id);
      setHistoryByRecord((current) => ({ ...current, [record.id]: events }));
    } catch {
      setMessage(`Unable to load version history for ${record.record_id}.`);
    }
  };

  const handleExportReport = () => {
    const header = [
      "Record ID",
      "Applicant",
      "Plot Number",
      "Survey Number",
      "Status",
      "Blockchain Hash",
      "Created By",
    ];

    const rows = records.map((r) => [
      r.record_id,
      r.owner_name,
      r.plot_number,
      r.survey_number || "",
      r.status,
      r.blockchain_hash || "",
      String(r.created_by ?? ""),
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    downloadTextFile("land-verification-report.csv", csv, "text/csv");
    setMessage("Report exported successfully.");
  };

  const handleExportDatabase = () => {
    downloadTextFile(
      "land-records.json",
      JSON.stringify(records, null, 2),
      "application/json"
    );
    setMessage("Database export downloaded.");
  };

  const handleNewVerification = async () => {
    await loadRecords();
    setSearchQuery("");
    setMessage("Verification list refreshed.");
  };

  const handleViewUploadedDocuments = () => {
    navigate("/admin/documents");
  };

  const handleManageRequests = () => {
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    searchRef.current?.focus();
  };

  const handleSearch = () => {
    searchRef.current?.focus();
  };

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
                Admin Dashboard
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">
                Government Record Verification Panel
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Review land applications, verify documents, and manage blockchain-backed records.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleExportReport}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                <Download className="h-4 w-4" />
                Export Report
              </button>

              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>

              <button
                onClick={handleNewVerification}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              >
                <RefreshCw className="h-4 w-4" />
                New Verification
              </button>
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

        {anomalies.length ? (
          <section className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5">
            <h3 className="font-semibold text-amber-950">Anomaly warnings ({anomalies.length})</h3>
            <ul className="mt-3 space-y-2 text-sm text-amber-900">
              {anomalies.map((anomaly) => (
                <li key={anomaly.record_id}>
                  <span className="font-semibold">{anomaly.record_id}:</span> {anomaly.warnings.join(" ")}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          <div
            ref={tableRef}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <h3 className="text-lg font-semibold">Land Verification Requests</h3>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleSearch}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>

                <button
                  onClick={handleManageRequests}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  <FileSearch className="h-4 w-4" />
                  Manage requests
                </button>
              </div>
            </div>

            <div className="mt-4">
              <input
                ref={searchRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by record, applicant, plot, status..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none"
              />
            </div>

            {loading ? (
              <div className="mt-8 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading records...
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Request ID</th>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Plot</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Sepolia Transaction</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((req) => (
                      <Fragment key={req.id}>
                      <tr key={req.id} className="border-t border-slate-200">
                        <td className="px-4 py-3 font-medium">{req.record_id}</td>
                        <td className="px-4 py-3">{req.owner_name}</td>
                        <td className="px-4 py-3">{req.plot_number}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              req.status === "approved"
                                ? "bg-emerald-50 text-emerald-700"
                                : req.status === "pending" || req.status === "under_review"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {req.blockchain_hash ? (
                            <a
                              href={`https://sepolia.etherscan.io/tx/${req.blockchain_hash}`}
                              target="_blank"
                              rel="noreferrer"
                              title={req.blockchain_hash}
                              className="font-mono text-xs text-emerald-800 underline"
                            >
                              {req.blockchain_hash.slice(0, 10)}...{req.blockchain_hash.slice(-8)}
                            </a>
                          ) : "Not anchored"}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => void toggleRecordDetails(req)}
                            className="font-medium text-emerald-800 underline"
                          >
                            {mapRecordId === req.id ? "Hide map" : "Review map"}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          {req.status === "pending" || req.status === "under_review" ? (
                            mapRecordId === req.id ? (
                              <div className="flex flex-col gap-2">
                                {req.status === "pending" ? (
                                  <button
                                    onClick={() => void handleStartReview(req.id)}
                                    className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
                                  >
                                    Start review
                                  </button>
                                ) : null}
                                <div className="flex gap-2">
                                <button
                                  onClick={() => handleApprove(req)}
                                  className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white"
                                >
                                  Approve & Anchor
                                </button>
                                <button
                                  onClick={() => handleReject(req.id)}
                                  className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-medium text-white"
                                >
                                  Reject
                                </button>
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500">Review map first</span>
                            )
                          ) : (
                            <span className="text-xs text-slate-500">No action</span>
                          )}
                        </td>
                      </tr>
                      {mapRecordId === req.id ? (
                        <tr key={`${req.id}-map`} className="border-t border-slate-200 bg-slate-50">
                          <td colSpan={7} className="p-4">
                            <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]">
                              <LandLocationMap
                                latitude={req.latitude}
                                longitude={req.longitude}
                                landMap={req.land_map}
                              />
                              <div className="space-y-2 text-sm text-slate-700">
                                <p className="font-semibold">Location evidence</p>
                                <p>Latitude: {req.latitude ?? "Not recorded"}</p>
                                <p>Longitude: {req.longitude ?? "Not recorded"}</p>
                                <p>{req.land_map ? "Boundary GeoJSON is available." : "No boundary GeoJSON submitted."}</p>
                                <p>Review the pin against the submitted documents before deciding.</p>
                              </div>
                            </div>
                            <div className="mt-5 grid gap-5 lg:grid-cols-2">
                              <section className="rounded-xl border border-slate-200 bg-white p-4">
                                <h4 className="font-semibold">Record version history</h4>
                                {historyByRecord[req.id]?.length ? (
                                  <ol className="mt-3 space-y-3">
                                    {historyByRecord[req.id].map((event) => (
                                      <li key={event.id} className="border-l-2 border-emerald-200 pl-3">
                                        <p className="text-sm font-medium capitalize">{event.event_type.replaceAll("_", " ")} · {event.status}</p>
                                        <p className="text-xs text-slate-600">{event.detail}</p>
                                        <p className="mt-1 text-xs text-slate-500">
                                          {event.actor_name || "System"}{event.created_at ? ` · ${new Date(event.created_at).toLocaleString()}` : ""}
                                        </p>
                                      </li>
                                    ))}
                                  </ol>
                                ) : <p className="mt-2 text-sm text-slate-500">No recorded history is available.</p>}
                              </section>
                              <section className="rounded-xl border border-slate-200 bg-white p-4">
                                <h4 className="font-semibold">Risk checks</h4>
                                {anomalies.find((item) => item.record_id === req.record_id)?.warnings.length ? (
                                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-amber-900">
                                    {anomalies.find((item) => item.record_id === req.record_id)?.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                                  </ul>
                                ) : <p className="mt-2 text-sm text-emerald-800">No automated anomalies detected.</p>}
                                {req.status === "approved" ? (
                                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                                    <img
                                      src={`${API_BASE_URL}/lands/public/${encodeURIComponent(req.record_id)}/qr`}
                                      alt={`Verification QR code for ${req.record_id}`}
                                      className="h-24 w-24"
                                    />
                                    <a className="text-sm font-medium text-emerald-800 underline" href={`/verify/${encodeURIComponent(req.record_id)}`} target="_blank" rel="noreferrer">
                                      Open public verification page
                                    </a>
                                  </div>
                                ) : null}
                              </section>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Admin Info</h3>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-slate-900 p-3 text-white">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Logged in as</p>
                    <h4 className="font-semibold">{fullName || email || "Admin Account"}</h4>
                    <p className="text-sm text-slate-600">
                      Admin ID: {adminId ?? "Unknown"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Admin Tools</h3>
              <div className="mt-4 space-y-3">
                <button
                  onClick={handleViewUploadedDocuments}
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <FileSearch className="h-4 w-4" />
                  View uploaded documents
                </button>
                <button
                  onClick={handleManageRequests}
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <ClipboardList className="h-4 w-4" />
                  Manage requests
                </button>
                <button
                  onClick={handleExportDatabase}
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-left text-sm font-medium"
                >
                  <Database className="h-4 w-4" />
                  Record database
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white/10 p-3">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-300">Verification Mode</p>
                  <h3 className="text-lg font-semibold">Official Approval Workflow</h3>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-slate-300">
                Every approval updates the status in the system record and anchors proof on blockchain.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Activity Log</h3>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Record approved and stored on blockchain
                </p>
                <p className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-rose-600" />
                  Invalid document rejected by admin
                </p>
                <p className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-amber-600" />
                  New verification request received
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}