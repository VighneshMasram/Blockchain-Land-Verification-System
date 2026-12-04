import { Fragment, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bell,
  Blocks,
  CalendarDays,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  MapPinned,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Popup,
  TileLayer,
} from "react-leaflet";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import VerificationTimeline, { type TimelineRecord } from "../components/common/VerificationTimeline";
import { apiGet } from "../services/api";
import { downloadLandPdf } from "../services/landService";
import type { GeoJsonObject } from "geojson";

type HistoryRecord = TimelineRecord & {
  id: number;
  owner_name: string;
  plot_number: string;
  area?: string | null;
  village?: string | null;
  taluka?: string | null;
  district?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  land_map?: string | null;
  block_number?: number | null;
};

const statuses = ["all", "pending", "under_review", "approved", "rejected", "transferred"] as const;
type RecordStatus = (typeof statuses)[number];

function formattedDate(value?: string | number | null) {
  if (value == null) return "Not recorded";
  const date = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not recorded"
    : date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function timestampValue(value?: string | number | null) {
  if (value == null) return 0;
  const parsed = typeof value === "number" ? value * 1000 : new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

function statusStyle(status: string) {
  if (status === "approved") return "bg-emerald-50 text-emerald-800";
  if (status === "rejected") return "bg-rose-50 text-rose-800";
  if (status === "transferred") return "bg-sky-50 text-sky-800";
  return "bg-amber-50 text-amber-800";
}

function parseBoundary(raw?: string | null): GeoJsonObject | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GeoJsonObject;
  } catch {
    return null;
  }
}

function PropertyMap({ records }: { records: HistoryRecord[] }) {
  const locatedRecords = records.filter(
    (record) => record.latitude != null && record.longitude != null
  );
  const center: [number, number] = locatedRecords.length
    ? [
        locatedRecords.reduce((sum, record) => sum + (record.latitude ?? 0), 0) / locatedRecords.length,
        locatedRecords.reduce((sum, record) => sum + (record.longitude ?? 0), 0) / locatedRecords.length,
      ]
    : [20.5937, 78.9629];

  if (!locatedRecords.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
        No saved locations are available for these records.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300">
      <MapContainer center={center} zoom={5} className="h-[420px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {locatedRecords.map((record) => {
          const boundary = parseBoundary(record.land_map);
          return (
            <Fragment key={record.id}>
              {boundary ? (
                <GeoJSON
                  data={boundary}
                  style={{ color: record.status === "rejected" ? "#dc2626" : "#16834c", fillOpacity: 0.16, weight: 2 }}
                />
              ) : null}
              <CircleMarker
                center={[record.latitude!, record.longitude!]}
                radius={8}
                pathOptions={{ color: "#ffffff", weight: 2, fillColor: record.status === "rejected" ? "#dc2626" : "#16834c", fillOpacity: 1 }}
              >
                <Popup>
                  <strong>{record.survey_number || record.record_id}</strong>
                  <br />
                  {record.owner_name} · {record.status}
                  <br />
                  <Link to={`/land/${record.id}`}>Open record</Link>
                </Popup>
              </CircleMarker>
            </Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
}

export default function VerificationHistory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = statuses.includes(searchParams.get("status") as RecordStatus)
    ? (searchParams.get("status") as RecordStatus)
    : "all";
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState<RecordStatus>(initialStatus);
  const mapMode = searchParams.get("view") === "map";

  useEffect(() => {
    let active = true;
    apiGet("/lands")
      .then((data: HistoryRecord[]) => {
        if (active) setRecords(data);
      })
      .catch(() => {
        if (active) setError("Unable to load your verification history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return records.filter((record) => {
      const matchesStatus = statusFilter === "all" || record.status === statusFilter;
      const matchesQuery = !normalizedQuery || [record.survey_number, record.record_id]
        .some((value) => value?.toLowerCase().includes(normalizedQuery));
      return matchesStatus && matchesQuery;
    });
  }, [records, query, statusFilter]);

  const notifications = useMemo(() => {
    const items = records.flatMap((record) => {
      const entries: { key: string; title: string; detail: string; time?: string | number | null }[] = [];
      if (record.documents?.length) {
        const latestUpload = record.documents
          .map((document) => document.uploaded_at)
          .filter((timestamp): timestamp is string => Boolean(timestamp))
          .sort()
          .at(-1);
        entries.push({ key: `${record.id}-docs`, title: "Documents uploaded", detail: record.record_id, time: latestUpload });
      }
      if (record.status === "approved") {
        entries.push({ key: `${record.id}-approved`, title: "Land approved", detail: record.record_id, time: record.reviewed_at });
      }
      if (record.blockchain_hash) {
        entries.push({ key: `${record.id}-chain`, title: "Blockchain generated", detail: record.record_id, time: record.verified_at });
      }
      if (record.status === "rejected") {
        entries.push({ key: `${record.id}-rejected`, title: "Application rejected", detail: record.rejection_reason || record.record_id, time: record.reviewed_at });
      }
      return entries;
    });
    return items.sort((left, right) => timestampValue(right.time) - timestampValue(left.time)).slice(0, 8);
  }, [records]);

  const setView = (view: "list" | "map") => {
    const next = new URLSearchParams(searchParams);
    if (view === "map") next.set("view", "map");
    else next.delete("view");
    setSearchParams(next);
  };

  const downloadPdf = async (record: HistoryRecord, kind: "certificate" | "report") => {
    try {
      await downloadLandPdf(record.id, kind);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "PDF download failed.");
    }
  };

  const statusCounts = useMemo(() => ({
    all: records.length,
    pending: records.filter((record) => record.status === "pending" || record.status === "under_review").length,
    approved: records.filter((record) => record.status === "approved").length,
    rejected: records.filter((record) => record.status === "rejected").length,
    transferred: records.filter((record) => record.status === "transferred").length,
  }), [records]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="border-b border-slate-200 pb-6">
          <p className="text-sm uppercase tracking-[0.18em] text-slate-500">Citizen Services</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Verification History</h1>
              <p className="mt-2 text-sm text-slate-600">Track each land record from submission through review and blockchain confirmation.</p>
            </div>
            <Link to="/upload" className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white">
              <FileText className="h-4 w-4" /> Upload New Record
            </Link>
          </div>
        </section>

        {error ? <div role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div> : null}

        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {statuses.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              aria-pressed={statusFilter === status}
              className={`flex items-center justify-between border-b-2 px-2 py-3 text-left text-sm capitalize ${statusFilter === status ? "border-emerald-700 font-semibold text-emerald-900" : "border-transparent text-slate-600 hover:text-slate-900"}`}
            >
              <span>{status === "all" ? "All records" : status}</span>
              <span className="text-xs tabular-nums">{statusCounts[status]}</span>
            </button>
          ))}
        </section>

        <section className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:max-w-xl">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search survey number or property ID"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <div className="inline-flex self-start rounded-lg border border-slate-300 bg-white p-1 sm:self-auto">
            <button type="button" onClick={() => setView("list")} className={`rounded-md px-3 py-1.5 text-sm ${!mapMode ? "bg-slate-900 text-white" : "text-slate-600"}`}>List</button>
            <button type="button" onClick={() => setView("map")} className={`rounded-md px-3 py-1.5 text-sm ${mapMode ? "bg-slate-900 text-white" : "text-slate-600"}`}>Map</button>
          </div>
        </section>

        {loading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" />Loading your requests…</div>
        ) : mapMode ? (
          <section className="mt-6"><PropertyMap records={filteredRecords} /></section>
        ) : (
          <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Survey / Property ID</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Officer</th>
                    <th className="px-4 py-3">Blockchain</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => (
                    <tr key={record.id} className="border-t border-slate-200 align-middle">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-900">{record.survey_number || "Survey not recorded"}</p>
                        <p className="mt-1 font-mono text-xs text-slate-500">{record.record_id}</p>
                      </td>
                      <td className="px-4 py-4 text-slate-600">{formattedDate(record.created_at)}</td>
                      <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(record.status)}`}>{record.status}</span></td>
                      <td className="px-4 py-4 text-slate-600">{record.reviewed_by_name || (record.status === "pending" ? "Awaiting assignment" : "Not recorded")}</td>
                      <td className="px-4 py-4">
                        {record.blockchain_hash ? <span className="inline-flex items-center gap-1.5 text-emerald-800"><Blocks className="h-4 w-4" />Generated</span> : <span className="text-slate-500">{record.status === "pending" ? "Waiting" : "Not generated"}</span>}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={`/land/${record.id}`} className="inline-flex items-center gap-1 font-medium text-emerald-800 underline">View <ExternalLink className="h-3.5 w-3.5" /></Link>
                          {record.status === "approved" && record.blockchain_hash ? (
                            <button type="button" onClick={() => downloadPdf(record, "certificate")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs font-medium"><Download className="h-3.5 w-3.5" />Certificate</button>
                          ) : null}
                          {record.status === "rejected" ? (
                            <>
                              <button type="button" onClick={() => downloadPdf(record, "report")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs font-medium"><Download className="h-3.5 w-3.5" />Report</button>
                              <Link to="/upload" className="rounded-md border border-slate-300 px-2 py-1.5 text-xs font-medium">Submit Again</Link>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!filteredRecords.length ? <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">No matching verification requests.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section id="notifications" className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              <h2 className="text-lg font-semibold">Request lifecycle</h2>
            </div>
            <p className="mt-2 text-sm text-slate-600">Open a record to see owner and property details, documents, map, full timeline, blockchain information, remarks, and available PDFs.</p>
            <p className="mt-3 text-xs text-slate-500">Only persisted milestones are displayed. Automated validation events are not currently recorded by the backend.</p>
          </div>
          <aside className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-semibold">Notifications</h2>
            </div>
            <ul className="mt-4 space-y-3">
              {notifications.length ? notifications.map((item) => (
                <li key={item.key} className="border-t border-slate-100 pt-3 first:border-0 first:pt-0">
                  <p className="text-sm font-medium text-slate-800">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.detail} · {formattedDate(item.time)}</p>
                </li>
              )) : <li className="text-sm text-slate-500">No record updates yet.</li>}
            </ul>
          </aside>
        </section>

        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <Link to="/history?status=approved" className="inline-flex items-center gap-2 text-emerald-800 underline"><FileCheck2 className="h-4 w-4" />Certificates</Link>
          <Link to="/history?view=map" className="inline-flex items-center gap-2 text-emerald-800 underline"><MapPinned className="h-4 w-4" />My properties map</Link>
          <a href="#notifications" className="inline-flex items-center gap-2 text-emerald-800 underline"><CalendarDays className="h-4 w-4" />Recent updates</a>
        </div>
      </main>
      <Footer />
    </div>
  );
}