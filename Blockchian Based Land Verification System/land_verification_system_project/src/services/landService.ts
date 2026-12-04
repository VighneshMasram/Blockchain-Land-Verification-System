import { API_BASE_URL, apiGet, apiPatch, apiPost } from "./api";

export type LandRecordCreate = {
  owner_name: string;
  plot_number: string;
  survey_number?: string;
  description?: string;
  land_map?: string;
  latitude: number;
  longitude: number;
  created_by?: number;
};

export function createLandRecord(data: LandRecordCreate) {
  return apiPost("/lands", data);
}

export function getLandRecords() {
  return apiGet("/lands");
}

export function getLandRecordById(id: string) {
  return apiGet(`/lands/${id}`);
}

export function getLandRecordHistory(landId: number) {
  return apiGet(`/lands/${landId}/history`);
}

export function getLandAnomalies() {
  return apiGet("/lands/admin/anomalies");
}

export function getPublicLandVerification(recordId: string) {
  return apiGet(`/lands/public/${encodeURIComponent(recordId)}`);
}

export function updateLandStatus(landId: number, status: string, rejection_reason?: string) {
  return apiPatch(`/lands/${landId}/status`, { status, rejection_reason });
}

export async function downloadLandPdf(landId: number, kind: "certificate" | "report") {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE_URL}/lands/${landId}/${kind}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail || "PDF download failed.");
  }

  const objectUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `land-${landId}-${kind}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}