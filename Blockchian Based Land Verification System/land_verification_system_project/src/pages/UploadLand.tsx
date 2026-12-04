import {
  CloudUpload,
  FileText,
  MapPinned,
  UserRound,
  Hash,
  CalendarDays,
} from "lucide-react";
import { useMemo, useState } from "react";
import NoticeBar from "../components/layout/NoticeBar";
import Header from "../components/layout/Header";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { createLandRecord } from "../services/landService";
import { API_BASE_URL } from "../services/api";
import LandLocationMap from "../components/common/LandLocationMap";

function getUserIdFromToken(): number | null {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    const payload = JSON.parse(json) as { sub?: string };

    const id = payload.sub ? Number(payload.sub) : NaN;
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

export default function UploadLand() {
  const userId = useMemo(() => getUserIdFromToken(), []);
  const [ownerName, setOwnerName] = useState("");
  const [plotNumber, setPlotNumber] = useState("");
  const [surveyNumber, setSurveyNumber] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [boundaryPoints, setBoundaryPoints] = useState<[number, number][]>([]);
  const [drawingBoundary, setDrawingBoundary] = useState(false);
  const [submittedDate, setSubmittedDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [uploadedCloudUrl, setUploadedCloudUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setUploadedCloudUrl("");

    if (!file) {
      setMessage("Please choose a file.");
      return;
    }

    if (!location) {
      setMessage("Click the map to select the land location.");
      return;
    }

    if (boundaryPoints.length > 0 && boundaryPoints.length < 3) {
      setMessage("A plot boundary needs at least three points, or clear the unfinished boundary.");
      return;
    }

    if (!userId) {
      setMessage("No user session found. Please login again.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setMessage("No auth token found. Please login again.");
      return;
    }

    try {
      setLoading(true);

      const land = await createLandRecord({
        owner_name: ownerName,
        plot_number: plotNumber,
        survey_number: surveyNumber || undefined,
        description: description || undefined,
        land_map: boundaryPoints.length >= 3
          ? JSON.stringify({
              type: "Feature",
              properties: {},
              geometry: {
                type: "Polygon",
                coordinates: [[
                  ...boundaryPoints.map(([latitude, longitude]) => [longitude, latitude]),
                  [boundaryPoints[0][1], boundaryPoints[0][0]],
                ]],
              },
            })
          : undefined,
        latitude: location.latitude,
        longitude: location.longitude,
        created_by: userId,
      });

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE_URL}/upload/${land.id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.text();
        throw new Error(err || "Upload failed");
      }

      const data: { file_url: string } = await res.json();
      setUploadedCloudUrl(data.file_url);
      setMessage(`Record ${land.record_id} created and file uploaded successfully.`);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to upload document.";
      setMessage(errorMessage);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NoticeBar />
      <Header />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
            Upload Land Documents
          </p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">
            Apply for Land Verification
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Submit plot details, land map coordinates, and upload required documents for official review.
          </p>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h3 className="text-lg font-semibold">Application Form</h3>

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Owner Name
                  </label>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <UserRound className="h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Enter owner name"
                      className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Plot Number
                  </label>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <MapPinned className="h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={plotNumber}
                      onChange={(e) => setPlotNumber(e.target.value)}
                      placeholder="Enter plot number"
                      className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Survey / Record ID
                  </label>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <Hash className="h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={surveyNumber}
                      onChange={(e) => setSurveyNumber(e.target.value)}
                      placeholder="Enter survey number"
                      className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Date of Submission
                  </label>
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    <input
                      type="date"
                      value={submittedDate}
                      onChange={(e) => setSubmittedDate(e.target.value)}
                      className="w-full bg-transparent text-sm outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Land Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter land details, area, boundaries, and remarks"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Select Land Location <span className="text-rose-600">*</span>
                </label>
                <p className="mb-3 text-sm text-slate-600">
                  Click the map to place the plot pin. You can adjust it by clicking again.
                </p>
                <LandLocationMap
                  latitude={location?.latitude}
                  longitude={location?.longitude}
                  interactive
                  drawingBoundary={drawingBoundary}
                  boundaryPoints={boundaryPoints}
                  onSelect={(latitude, longitude) => setLocation({ latitude, longitude })}
                  onBoundaryPoint={(latitude, longitude) => setBoundaryPoints((points) => [...points, [latitude, longitude]])}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!location}
                    onClick={() => setDrawingBoundary((drawing) => !drawing)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 disabled:opacity-50"
                  >
                    {drawingBoundary ? "Finish boundary points" : "Draw plot boundary"}
                  </button>
                  {boundaryPoints.length ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setBoundaryPoints((points) => points.slice(0, -1))}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700"
                      >
                        Undo last point
                      </button>
                      <button
                        type="button"
                        onClick={() => { setBoundaryPoints([]); setDrawingBoundary(false); }}
                        className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700"
                      >
                        Clear boundary
                      </button>
                    </>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                  <span>
                    {location
                      ? `Latitude ${location.latitude.toFixed(6)}, longitude ${location.longitude.toFixed(6)}`
                      : "No location selected"}
                  </span>
                  {boundaryPoints.length ? <span>{boundaryPoints.length} boundary point(s) selected</span> : null}
                  {location ? (
                    <button
                      type="button"
                      onClick={() => setLocation(null)}
                      className="text-sm font-medium text-rose-700 underline"
                    >
                      Clear pin
                    </button>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Upload Documents
                </label>
                <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <CloudUpload className="mx-auto h-10 w-10 text-slate-400" />
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Drag and drop files here or click to browse
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Supported: PDF, JPG, PNG
                  </p>
                  <input
                    type="file"
                    className="mt-4 block w-full text-sm"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>

              {message ? (
                <div className="space-y-1 text-sm text-slate-700">
                  <p>{message}</p>
                  {uploadedCloudUrl ? (
                    <a
                      href={uploadedCloudUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all font-medium text-emerald-800 underline"
                    >
                      Cloud URL: {uploadedCloudUrl}
                    </a>
                  ) : null}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                {loading ? "Submitting..." : "Submit Verification Request"}
              </button>
            </form>
          </div>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Required Documents</h3>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-500" />
                  Ownership proof
                </p>
                <p className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-500" />
                  Identity proof
                </p>
                <p className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-500" />
                  Land tax / mutation document
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm">
              <h3 className="text-lg font-semibold">Cloud Upload</h3>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Uploaded files are stored in cloud storage and linked to the land verification request.
              </p>
            </div>
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
}