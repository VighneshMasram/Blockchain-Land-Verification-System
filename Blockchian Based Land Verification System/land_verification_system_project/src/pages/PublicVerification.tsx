import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Blocks, Search, ShieldCheck } from "lucide-react";
import Footer from "../components/layout/Footer";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import NoticeBar from "../components/layout/NoticeBar";
import LandLocationMap from "../components/common/LandLocationMap";
import { API_BASE_URL } from "../services/api";
import { getPublicLandVerification } from "../services/landService";

type PublicRecord = {
  record_id: string;
  owner_name: string;
  plot_number: string;
  status: string;
  blockchain_hash: string;
  blockchain_verified: boolean;
  block_number?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  land_map?: string | null;
  documents: { file_hash?: string | null; hash_matches: boolean }[];
};

export default function PublicVerification() {
  const { recordId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(recordId ?? "");
  const [record, setRecord] = useState<PublicRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(recordId));
  const [error, setError] = useState("");

  useEffect(() => {
    setQuery(recordId ?? "");
    if (!recordId) {
      setRecord(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError("");
    getPublicLandVerification(recordId)
      .then((data: PublicRecord) => {
        if (active) setRecord(data);
      })
      .catch((reason: unknown) => {
        if (active) {
          setRecord(null);
          const message = reason instanceof Error ? reason.message.toLowerCase() : "";
          setError(
            message.includes("unavailable")
              ? "Blockchain verification is temporarily unavailable. Please try again later."
              : "No approved, blockchain-anchored record was found for that ID."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [recordId]);

  const searchRecord = (event: React.FormEvent) => {
    event.preventDefault();
    const id = query.trim();
    if (id) navigate(`/verify/${encodeURIComponent(id)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-800"><ShieldCheck className="h-6 w-6" /></div>
            <div>
              <p className="text-sm uppercase tracking-[0.18em] text-slate-500">Public verification</p>
              <h1 className="text-2xl font-bold sm:text-3xl">Verify a land record</h1>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
            Search an approved record by its record ID or open this page from its QR code.
            Only approved records with a Sepolia blockchain transaction are shown.
          </p>
          <form onSubmit={searchRecord} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Enter record ID, e.g. LR-1234ABCD"
              aria-label="Land record ID"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-700"
            />
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">
              <Search className="h-4 w-4" /> Verify record
            </button>
          </form>

          {error ? <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p> : null}
          {loading ? <p className="mt-6 text-sm text-slate-600">Checking the verification record…</p> : null}

          {record ? (
            <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
              <div className="space-y-5">
                <div className={`rounded-2xl border p-4 ${record.blockchain_verified ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}>
                  <p className={`flex items-center gap-2 font-semibold ${record.blockchain_verified ? "text-emerald-900" : "text-rose-900"}`}>
                    <ShieldCheck className="h-5 w-5" />{record.blockchain_verified ? "Approved and blockchain-verified" : "Blockchain integrity check failed"}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">Record ID: {record.record_id}</p>
                  <p className={`mt-2 text-sm font-medium ${record.blockchain_verified ? "text-emerald-800" : "text-rose-700"}`}>
                    {record.blockchain_verified ? "On-chain record hash matches current land data." : "On-chain hash does not match the current land data."}
                  </p>
                </div>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs uppercase text-slate-500">Owner name</dt><dd className="mt-1 font-medium">{record.owner_name}</dd></div>
                  <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs uppercase text-slate-500">Plot number</dt><dd className="mt-1 font-medium">{record.plot_number}</dd></div>
                  <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs uppercase text-slate-500">Status</dt><dd className="mt-1 font-medium capitalize">{record.status}</dd></div>
                  <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                    <dt className="text-xs uppercase text-slate-500">Sepolia transaction</dt>
                    <dd className="mt-1 break-all font-mono text-xs">
                      <a className="text-emerald-800 underline" href={`https://sepolia.etherscan.io/tx/${record.blockchain_hash}`} target="_blank" rel="noreferrer">{record.blockchain_hash}</a>
                    </dd>
                  </div>
                </dl>
                <section>
                  <h2 className="mb-3 font-semibold">Document integrity</h2>
                  {record.documents.length ? (
                    <ul className="space-y-2">
                      {record.documents.map((document, index) => (
                        <li key={`${document.file_hash ?? "document"}-${index}`} className="rounded-xl border border-slate-200 p-3">
                          <p className={`text-sm font-medium ${document.hash_matches ? "text-emerald-800" : "text-rose-700"}`}>
                            {document.hash_matches ? "SHA-256 matches stored file" : "Hash mismatch or file unavailable"}
                          </p>
                          <p className="mt-1 break-all font-mono text-xs text-slate-500">{document.file_hash || "Hash not recorded"}</p>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-slate-600">No document hash was recorded.</p>}
                </section>
                <section>
                  <h2 className="mb-3 font-semibold">Map location</h2>
                  {record.latitude != null && record.longitude != null ? (
                    <LandLocationMap latitude={record.latitude} longitude={record.longitude} landMap={record.land_map} />
                  ) : <p className="text-sm text-slate-600">Location was not recorded.</p>}
                </section>
              </div>
              <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                <p className="font-semibold">Shareable QR code</p>
                <img
                  src={`${API_BASE_URL}/lands/public/${encodeURIComponent(record.record_id)}/qr`}
                  alt={`QR code for ${record.record_id}`}
                  className="mx-auto mt-3 h-44 w-44"
                />
                <p className="mt-2 break-all text-xs text-slate-500">{window.location.origin}/verify/{record.record_id}</p>
                <p className="mt-4 flex items-center justify-center gap-1 text-xs text-slate-500"><Blocks className="h-3.5 w-3.5" />Blockchain proof is read-only</p>
              </aside>
            </div>
          ) : null}
        </section>
        <p className="mt-5 text-center text-xs text-slate-500">This public page provides a verification reference, not a government-issued land title or proof of legal ownership.</p>
        <div className="mt-4 text-center"><Link to="/" className="text-sm text-emerald-800 underline">Return to home</Link></div>
      </main>
      <Footer />
    </div>
  );
}
