import { apiPost } from "./api";

export type AnchorRecordPayload = {
  record_id: string;
};

export type AnchorRecordResponse = {
  message: string;
  record_id: string;
  transaction_hash: string;
  block_number: number;
  payload_hash: string;
};

export function anchorRecord(payload: AnchorRecordPayload) {
  return apiPost("/blockchain/anchor", payload) as Promise<AnchorRecordResponse>;
}