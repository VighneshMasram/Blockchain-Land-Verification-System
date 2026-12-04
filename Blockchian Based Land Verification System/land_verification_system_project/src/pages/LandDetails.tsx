import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  FileText,
  MapPinned,
  UserRound,
  Hash,
  ShieldCheck,
  CalendarDays,
  Blocks,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Download,
} from "lucide-react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { getLandRecordById } from "../services/landService";
import LandLocationMap from "../components/common/LandLocationMap";
import { API_BASE_URL } from "../services/api";
import { downloadLandPdf } from "../services/landService";
import VerificationTimeline from "../components/common/VerificationTimeline";

type DocumentItem = {
  id: number;
  file_name: string;
  file_url: string;
  uploaded_at?: string | null;
  document_type?: string | null;
  file_hash?: string | null;
  is_verified?: boolean;
};

type LandRecord = {
  id: number;
  record_id: string;
  owner_name: string;
  plot_number: string;
  survey_number?: string | null;
  area?: string | null;
  land_type?: string | null;
  village?: string | null;
  taluka?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  description?: string | null;
  land_map?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: string;
  created_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by_name?: string | null;
  rejection_reason?: string | null;
  blockchain_hash?: string | null;
  block_number?: number | null;
  verified_at?: number | null;
  documents?: DocumentItem[];
};

export default function LandDetails() {
  const { id } = useParams();
  const [record, setRecord] = useState<LandRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const isAnchored = record?.status === "approved" && Boolean(record.blockchain_hash);
  const blockchainStatus = isAnchored
    ? "Verified on Sepolia"
    : record?.status === "rejected"
    ? "Not approved"
    : record?.status === "approved"
    ? "Approved, awaiting anchor"
    : "Awaiting admin approval";

  const copyTransactionHash = async () => {
    if (!record?.blockchain_hash) return;

    try {
      await navigator.clipboard.writeText(record.blockchain_hash);
      setCopied(true);
    } catch {
      setMessage("Could not copy the transaction hash in this browser.");
    }
  };

  const downloadRecordPdf = async (kind: "certificate" | "report") => {
    if (!record) return;
    try {
      await downloadLandPdf(record.id, kind);
    } catch (downloadError) {
      setMessage(downloadError instanceof Error ? downloadError.message : "Unable to download this PDF.");
    }
  };

  const viewDocument = async (documentId: number) => {
    const previewWindow = window.open("about:blank", "_blank");
    if (!previewWindow) {
      setMessage("Allow pop-ups to view uploaded documents.");
      return;
    }
    previewWindow.opener = null;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/upload/documents/${documentId}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!response.ok) throw new Error("Document preview failed");

      const previewUrl = URL.createObjectURL(await response.blob());
      previewWindow.location.href = previewUrl;
      window.setTimeout(() => URL.revokeObjectURL(previewUrl), 60_000);
    } catch {
      previewWindow.close();
      setMessage("Unable to open this document. Check your access and try again.");
    }
  };

  useEffect(() => {
    const loadRecord = async () => {
      try {
        setLoading(true);
        const data = await getLandRecordById(id || "");
        setRecord(data);
      } catch {
        setMessage("Failed to load land record.");
      } finally {
        setLoading(false);
      }
    };

    loadRecord();
  }, [id]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
            Land Record Details
          </p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">
            Record ID: {id}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            View land ownership information, uploaded documents, map preview, and blockchain verification status.
          </p>
        </section>

        {message ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
            {message}
          </div>
        ) : null}

        {loading ? (
          <div className="mt-8 flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-slate-600" />
            <p className="text-sm text-slate-600">Loading land record...</p>
          </div>
        ) : (
          <section className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Basic Land Information</h3>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <UserRound className="h-4 w-4" />
                      Owner Name
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {record?.owner_name || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <MapPinned className="h-4 w-4" />
                      Plot Number
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {record?.plot_number || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <Hash className="h-4 w-4" />
                      Survey / Record ID
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {record?.record_id || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <CalendarDays className="h-4 w-4" />
                      Status
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {record?.status || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-700">Area / Land Type</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {[record?.area, record?.land_type].filter(Boolean).join(" · ") || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-700">Village / Taluka</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {[record?.village, record?.taluka].filter(Boolean).join(", ") || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-700">District / State</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {[record?.district, record?.state].filter(Boolean).join(", ") || "N/A"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-700">PIN Code</p>
                    <p className="mt-2 text-sm text-slate-600">{record?.pincode || "N/A"}</p>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-700">Description</p>
                  <p className="mt-2 text-sm text-slate-600">
                    {record?.description || "No description available."}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Verification Timeline</h3>
                <p className="mb-5 mt-2 text-sm text-slate-600">
                  Recorded submission, document, review, and blockchain events.
                </p>
                {record ? <VerificationTimeline record={record} /> : <p className="text-sm text-slate-500">Record details are unavailable.</p>}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Land Map Preview</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Submitted pin and any available plot boundary.
                </p>
                <div className="mt-4">
                  {record?.latitude != null && record.longitude != null ? (
                    <LandLocationMap
                      latitude={record.latitude}
                      longitude={record.longitude}
                      landMap={record.land_map}
                    />
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                      No location was recorded for this legacy land record.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Uploaded Documents</h3>

                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Document</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record?.documents?.length ? record.documents.map((doc) => (
                        <tr key={doc.id} className="border-t border-slate-200">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-slate-500" />
                              {doc.file_name}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {doc.document_type?.replaceAll("_", " ") || "Other"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${doc.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}
                            >
                              {doc.is_verified ? "Verified" : doc.file_hash ? "Hash recorded" : "Pending review"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => viewDocument(doc.id)}
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View
                            </button>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td className="px-4 py-5 text-center text-slate-500" colSpan={4}>
                            No documents uploaded.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Verification Status</h3>
                <div className={`mt-4 rounded-2xl p-4 ${isAnchored ? "bg-emerald-50" : record?.status === "rejected" ? "bg-rose-50" : "bg-amber-50"}`}>
                  <div className={`flex items-center gap-2 text-sm font-medium ${isAnchored ? "text-emerald-700" : record?.status === "rejected" ? "text-rose-700" : "text-amber-800"}`}>
                    <ShieldCheck className="h-4 w-4" />
                    {blockchainStatus}
                  </div>
                  <p className={`mt-2 text-sm ${isAnchored ? "text-emerald-700" : record?.status === "rejected" ? "text-rose-700" : "text-amber-800"}`}>
                    {isAnchored
                      ? "The admin approved this record and its verification was anchored on Sepolia."
                      : record?.status === "rejected"
                      ? "The admin rejected this land application."
                      : "This record is awaiting admin approval and Sepolia anchoring."}
                  </p>
                  {record?.status === "approved" && record.blockchain_hash ? (
                    <button type="button" onClick={() => downloadRecordPdf("certificate")} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white">
                      <Download className="h-4 w-4" />Download Verification Certificate
                    </button>
                  ) : record?.status === "rejected" ? (
                    <button type="button" onClick={() => downloadRecordPdf("report")} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-3 py-2 text-sm font-medium text-white">
                      <Download className="h-4 w-4" />Download Rejection Report
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="blockchain-card min-w-0 rounded-2xl border border-slate-700 bg-slate-900 p-5 text-white shadow-lg sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-white/10 p-2 text-emerald-300">
                    <Blocks className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold">Blockchain Record</h3>
                </div>

                <div className="mt-5 space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-slate-400">Status</p>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isAnchored ? "bg-emerald-600 text-white" : "bg-slate-700 text-slate-200"}`}>
                      {blockchainStatus}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm text-slate-400">Transaction Hash</p>
                    {record?.blockchain_hash ? (
                      <>
                        <code className="mt-2 block overflow-hidden whitespace-pre-wrap break-all rounded-lg bg-slate-800 p-3 font-mono text-xs leading-5 text-emerald-300">
                          {record.blockchain_hash}
                        </code>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={copyTransactionHash}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-800"
                          >
                            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copied ? "Copied" : "Copy hash"}
                          </button>
                          <a
                            href={`https://sepolia.etherscan.io/tx/${record.blockchain_hash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300 hover:text-emerald-200"
                          >
                            View transaction
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </>
                    ) : (
                      <p className="mt-2 rounded-lg bg-slate-800 p-3 text-sm text-slate-300">
                        No transaction has been recorded yet.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-slate-700 pt-4">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Block Number</p>
                      <p className="mt-1 break-all font-semibold text-white">
                        {record?.block_number ?? "Not available"}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Confirmed At</p>
                      <p className="mt-1 flex items-start gap-1.5 text-sm font-medium text-white">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        {record?.verified_at
                          ? new Date(record.verified_at * 1000).toLocaleString()
                          : "Not available"}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-slate-300">
                    This Sepolia transaction anchors the record hash for later integrity checks.
                  </p>
                  {isAnchored && record ? (
                    <div className="flex items-center gap-4 border-t border-slate-700 pt-4">
                      <img
                        src={`${API_BASE_URL}/lands/public/${encodeURIComponent(record.record_id)}/qr`}
                        alt={`Public verification QR code for ${record.record_id}`}
                        className="h-24 w-24 rounded bg-white p-1"
                      />
                      <div>
                        <p className="text-sm font-semibold">Public verification</p>
                        <a
                          href={`/verify/${encodeURIComponent(record.record_id)}`}
                          className="mt-2 inline-block text-sm text-emerald-300 underline"
                        >
                          Open shareable record page
                        </a>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-semibold">Remarks</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {record?.status === "rejected"
                    ? record.rejection_reason || "The reviewer did not provide a rejection reason."
                    : record?.reviewed_by_name
                    ? `Reviewed by ${record.reviewed_by_name}.`
                    : "No reviewer remarks have been recorded."}
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}