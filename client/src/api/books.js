import { request } from "./request.js";

export async function fetchBooks(filters = {}, signal) {
  const params = new URLSearchParams();

  if (filters.genre) params.set("genre", filters.genre);
  if (filters.read) params.set("read", filters.read);
  if (filters.author) params.set("author", filters.author);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.order) params.set("order", filters.order);
  if (filters.page) params.set("page", filters.page);
  if (filters.limit) params.set("limit", filters.limit);

  const query = params.toString();

  return request(
    query ? `/api/books?${query}` : "/api/books",
    { signal }
  );
}

export async function fetchStats(signal) {
  const result = await request("/api/stats", { signal });
  return result.data;
}

export async function createBook(bookData) {
  const result = await request("/api/books", {
    method: "POST",
    body: JSON.stringify(bookData)
  });

  return result.data;
}

export async function replaceBookById(id, bookData) {
  const result = await request(`/api/books/${id}`, {
    method: "PUT",
    body: JSON.stringify(bookData)
  });

  return result.data;
}

export async function patchBookById(id, partialData) {
  const result = await request(`/api/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(partialData)
  });

  return result.data;
}

export async function deleteBookById(id) {
  await request(`/api/books/${id}`, {
    method: "DELETE"
  });
}