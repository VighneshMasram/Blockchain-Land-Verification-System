import { apiPost } from "./api";

export type LoginResponse = {
  access_token: string;
  token_type: string;
};

export function loginUser(email: string, password: string) {
  return apiPost("/auth/login", { email, password }) as Promise<LoginResponse>;
}

export function registerUser(data: {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}) {
  return apiPost("/auth/register", data) as Promise<LoginResponse>;
}