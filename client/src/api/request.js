const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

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