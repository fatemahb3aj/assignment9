import { request } from "./request.js";

export async function getAuthors() {
  const result = await request("/api/authors");
  return result.data;
}

export async function addAuthor(author) {
  const result = await request("/api/authors", {
    method: "POST",
    body: JSON.stringify(author)
  });

  return result.data;
}

export async function updateAuthor(id, author) {
  const result = await request(`/api/authors/${id}`, {
    method: "PATCH",
    body: JSON.stringify(author)
  });

  return result.data;
}

export async function deleteAuthor(id) {
  await request(`/api/authors/${id}`, {
    method: "DELETE"
  });
}