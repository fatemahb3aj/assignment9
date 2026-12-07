const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

let token = localStorage.getItem("token");
let unauthorizedHandler = null;

export function setToken(newToken) {
  token = newToken;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...options.headers
  };

  const sentToken = token;

  if (sentToken) {
    headers.Authorization = `Bearer ${sentToken}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && sentToken && sentToken === token) {
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    const message = data.details?.length
      ? data.details.join(", ")
      : data.error || "Request failed";

    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  return {
    data,
    total: Number(response.headers.get("X-Total-Count") || 0)
  };
}