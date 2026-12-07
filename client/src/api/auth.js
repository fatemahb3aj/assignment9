import { request } from "./request.js";

export async function register(email, password) {
  const result = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });

  return result.data;
}

export async function login(email, password) {
  const result = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });

  return result.data;
}

export async function getMe() {
  const result = await request("/api/me");

  return result.data;
}