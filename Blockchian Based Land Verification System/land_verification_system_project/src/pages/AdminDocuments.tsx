import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, FileSearch, Loader2, Search } from "lucide-react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { API_BASE_URL, apiGet } from "../services/api";

type UploadedDocument = {
  id: number;
  land_id: number;
  record_id: string;
  owner_name: string;
  applicant_name?: string | null;
  applicant_email?: string | null;
  plot_number: string;
  survey_number?: string | null;
  status: string;
  file_name: string;
  file_url: string;
  s3_key?: string | null;
  content_type?: string | null;
  file_hash?: string | null;
  is_verified: boolean;
  uploaded_at?: string | null;
};

export default function AdminDocuments() {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiGet("/admin/documents")
      .then((data: UploadedDocument[]) => {
        if (active) setDocuments(data);
      })
      .catch(() => {
        if (active) setError("Unable to load documents. Confirm you are signed in as an admin.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredDocuments = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return documents;
    return documents.filter((document) =>
      [
        document.record_id,
        document.owner_name,
        document.applicant_name,
        document.applicant_email,
        document.plot_number,
        document.survey_number,
        document.file_name,
        document.file_url,
        document.s3_key,
        document.content_type,
      ].some((value) => value?.toLowerCase().includes(search))
    );
  }, [documents, query]);

  const viewDocument = async (documentId: number) => {
    const previewWindow = window.open("about:blank", "_blank");
    if (!previewWindow) {
      setError("Allow pop-ups to preview uploaded documents.");
      return;
    }
    previewWindow.opener = null;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/upload/documents/${documentId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error("Document preview failed.");
      const objectUrl = URL.createObjectURL(await response.blob());
      previewWindow.location.href = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch {
      previewWindow.close();
      setError("Unable to open this document. Check the file and your admin access.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="border-b border-slate-200 pb-6">
          <p className="text-sm uppercase tracking-[0.18em] text-slate-500">Admin Workspace</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Uploaded Documents</h1>
              <p className="mt-2 text-sm text-slate-600">
                Review cloud files submitted by every land-record applicant.
              </p>
            </div>
            <Link to="/admin" className="text-sm font-medium text-emerald-800 underline">
              Back to admin dashboard
            </Link>
          </div>
        </section>

        {error ? (
          <div role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:w-[min(100%,36rem)]">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search record, owner, filename, or cloud URL"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <p className="text-sm text-slate-500">
            {loading ? "Loading documents…" : `${filteredDocuments.length} of ${documents.length} documents`}
          </p>
        </section>

        <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {loading ? (
            <div className="flex items-center gap-2 p-6 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin" />Loading all uploaded documents…
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">File name</th>
                    <th className="px-4 py-3">Record ID</th>
                    <th className="px-4 py-3">Owner / applicant</th>
                    <th className="px-4 py-3">Content type</th>
                    <th className="px-4 py-3">Cloud URL</th>
                    <th className="px-4 py-3">Integrity</th>
                    <th className="px-4 py-3">Open / view</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDocuments.map((document) => (
                    <tr key={document.id} className="border-t border-slate-200 align-middle">
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">{document.file_name}</p>
                        {document.uploaded_at ? (
                          <p className="mt-1 text-xs text-slate-500">{new Date(document.uploaded_at).toLocaleString()}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-4">
                        <Link to={`/land/${document.land_id}`} className="font-semibold text-emerald-800 underline">
                          {document.record_id}
                        </Link>
                        <p className="mt-1 text-xs text-slate-500">Plot {document.plot_number}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">{document.applicant_name || document.owner_name}</p>
                        <p className="mt-1 text-xs text-slate-500">Owner: {document.owner_name}</p>
                        {document.applicant_email ? <p className="mt-1 text-xs text-slate-500">{document.applicant_email}</p> : null}
                      </td>
                      <td className="px-4 py-4 text-slate-700">{document.content_type || "Unknown"}</td>
                      <td className="max-w-sm px-4 py-4">
                        <code title={document.file_url} className="break-all text-xs text-slate-700">
                          {document.file_url}
                        </code>
                        {document.s3_key ? <p className="mt-1 break-all font-mono text-[10px] text-slate-500">{document.s3_key}</p> : null}
                      </td>
                      <td className="px-4 py-4">
                        <p className={`text-xs font-medium ${document.is_verified ? "text-emerald-700" : "text-rose-700"}`}>
                          {document.is_verified ? "Hash matches" : "Mismatch / unavailable"}
                        </p>
                        <p className="mt-1 max-w-xs break-all font-mono text-[10px] text-slate-500">{document.file_hash || "No hash recorded"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => void viewDocument(document.id)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileSearch className="h-3.5 w-3.5" />View securely
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!filteredDocuments.length ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                        {documents.length ? "No documents match your search." : "No uploaded documents found."}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
