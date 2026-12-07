
import { useAuth } from "./context/AuthContext.jsx";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useState, useEffect } from "react";
import {
  fetchBooks,
  fetchStats,
  createBook,
  replaceBookById,
  patchBookById,
  deleteBookById,
} from "./api/books.js";

import {
  getAuthors,
  addAuthor,
  updateAuthor,
  deleteAuthor,
} from "./api/authors.js";

import StatsPanel from "./components/StatsPanel.jsx";
import BookForm from "./components/BookForm.jsx";
import "./App.css";
import LoginForm from "./components/LoginForm.jsx";

const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other"
];

function ReadingList() {
  const { user, logout } = useAuth();
  const isAdmin = user.role === "admin";

  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    q: "",
    genre: "",
    read: "",
    author: "",
    tag: "",
    sort: "createdAt",
    order: "asc",
    page: 1,
    limit: 10
  });

  const [editingBook, setEditingBook] = useState(null);
  const [authorName, setAuthorName] = useState("");
  const [authorBorn, setAuthorBorn] = useState("");
  const [selectedAuthor, setSelectedAuthor] = useState("");
  const [editingAuthor, setEditingAuthor] = useState(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const totalPages = Math.max(
    1,
    Math.ceil(total / filters.limit)
  );

  function reload() {
    setRefresh(value => value + 1);
  }

  function changeFilter(name, value) {
    setFilters(previous => ({
      ...previous,
      [name]: value,
      page: 1
    }));
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [booksResult, statsData, authorsData] =
          await Promise.all([
            fetchBooks(filters, controller.signal),
            fetchStats(controller.signal),
            getAuthors()
          ]);

        if (!controller.signal.aborted) {
          setBooks(booksResult.data);
          setTotal(booksResult.total);
          setStats(statsData);
          setAuthors(authorsData);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [filters, refresh]);

  async function handleAdd(payload) {
    setBusy(true);
    setError("");

    try {
      await createBook(payload);
      reload();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate(payload) {
    setBusy(true);
    setError("");

    try {
      await replaceBookById(editingBook.id, payload);
      setEditingBook(null);
      reload();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleRead(book) {
    setBusy(true);
    setError("");

    try {
      const nextRead = !book.read;

      await patchBookById(book.id, {
        read: nextRead,
        rating: nextRead ? book.rating : null
      });

      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRate(book, ratingValue) {
    setBusy(true);
    setError("");

    try {
      await patchBookById(book.id, {
        rating: ratingValue === ""
          ? null
          : Number(ratingValue)
      });

      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    setBusy(true);
    setError("");

    try {
      await deleteBookById(id);

      if (editingBook?.id === id) {
        setEditingBook(null);
      }

      if (books.length === 1 && filters.page > 1) {
        setFilters(previous => ({
          ...previous,
          page: previous.page - 1
        }));
      }

      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddAuthor(event) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      const payload = {
        name: authorName.trim()
      };

      if (authorBorn !== "") {
        payload.born = Number(authorBorn);
      }

      if (editingAuthor) {
        await updateAuthor(editingAuthor.id, payload);
        setEditingAuthor(null);
      } else {
        await addAuthor(payload);
      }

      setAuthorName("");
      setAuthorBorn("");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleEditAuthor() {
    const author = authors.find(a => a.id === selectedAuthor);

    if (!author) return;

    setEditingAuthor(author);
    setAuthorName(author.name);
    setAuthorBorn(author.born ?? "");
    setError("");
  }

  function handleCancelAuthorEdit() {
    setEditingAuthor(null);
    setAuthorName("");
    setAuthorBorn("");
    setError("");
  }

  async function handleDeleteAuthor() {
    if (!selectedAuthor) return;

    setBusy(true);
    setError("");

    try {
      await deleteAuthor(selectedAuthor);

      if (filters.author === selectedAuthor) {
        changeFilter("author", "");
      }

      if (editingAuthor?.id === selectedAuthor) {
        setEditingAuthor(null);
        setAuthorName("");
        setAuthorBorn("");
      }

      setSelectedAuthor("");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container">

      <h1>Reading List</h1>

      <div className="user-info">
        <p>Email: {user.email}</p>
        <p>Role: {user.role}</p>
        <button onClick={logout}>Logout</button>
      </div>

      <StatsPanel stats={stats} />

      {error && <p className="error">{error}</p>}

      <section className="card">
        <h2>Manage Authors</h2>

        <form onSubmit={handleAddAuthor}>
          <input
            placeholder="Author name"
            value={authorName}
            onChange={e => setAuthorName(e.target.value)}
            maxLength={100}
            required
          />

          <input
            type="number"
            placeholder="Birth year (optional)"
            value={authorBorn}
            min={1000}
            max={new Date().getFullYear()}
            onChange={e => setAuthorBorn(e.target.value)}
          />

          <button
            type="submit"
            disabled={busy || !authorName.trim()}
          >
            {editingAuthor ? "Save Changes" : "Add Author"}
          </button>

          {editingAuthor && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCancelAuthorEdit}
            >
              Cancel
            </button>
          )}
        </form>

        {isAdmin && (
          <div className="actions">
            <select
              value={selectedAuthor}
              onChange={e => setSelectedAuthor(e.target.value)}
              disabled={busy}
            >
              <option value="">Select author</option>

              {authors.map(author => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>

            <button
              disabled={busy || !selectedAuthor}
              onClick={handleEditAuthor}
            >
              Edit Author
            </button>

            <button
              disabled={busy || !selectedAuthor}
              onClick={handleDeleteAuthor}
            >
              Delete Author
            </button>
          </div>
        )}
      </section>

      <section className="card">
        <h2>
          {editingBook ? "Edit Book" : "Add a Book"}
        </h2>

        <BookForm
          key={editingBook?.id || "new"}
          authors={authors}
          busy={busy}
          onSubmit={editingBook ? handleUpdate : handleAdd}
          initialData={editingBook}
          onCancel={
            editingBook
              ? () => setEditingBook(null)
              : null
          }
        />
      </section>

      <section className="filters">

        <input
          placeholder="Search title or author..."
          value={filters.q}
          onChange={e => changeFilter("q", e.target.value)}
        />

        <select
          value={filters.genre}
          onChange={e => changeFilter("genre", e.target.value)}
        >
          <option value="">All Genres</option>

          {GENRES.map(genre => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>

        <select
          value={filters.read}
          onChange={e => changeFilter("read", e.target.value)}
        >
          <option value="">All Status</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>

        <select
          value={filters.author}
          onChange={e => changeFilter("author", e.target.value)}
        >
          <option value="">All Authors</option>

          {authors.map(author => (
            <option key={author.id} value={author.id}>
              {author.name}
            </option>
          ))}
        </select>

        <input
          placeholder="Filter by tag"
          value={filters.tag}
          onChange={e => changeFilter("tag", e.target.value)}
        />

        <select
          value={filters.sort}
          onChange={e => changeFilter("sort", e.target.value)}
        >
          <option value="createdAt">Sort: Date Added</option>
          <option value="title">Sort: Title</option>
          <option value="year">Sort: Year</option>
          <option value="rating">Sort: Rating</option>
        </select>

        <select
          value={filters.order}
          onChange={e => changeFilter("order", e.target.value)}
        >
          <option value="asc">Asc</option>
          <option value="desc">Desc</option>
        </select>

        <select
          value={filters.limit}
          onChange={e =>
            changeFilter("limit", Number(e.target.value))
          }
        >
          <option value={5}>5 per page</option>
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
        </select>

      </section>

      {loading ? (
        <p>Loading...</p>
      ) : books.length === 0 ? (
        <p>No books found.</p>
      ) : (
        <ul className="book-list">

          {books.map(book => (
            <li key={book.id} className="book-item">

              <div>
                <strong>{book.title}</strong>
                {" by "}
                {book.author?.name || "Unknown author"}
                {" "}
                ({book.year}) —{" "}
                <span>[{book.genre}]</span>

                {book.tags?.length > 0 && (
                  <p>Tags: {book.tags.join(", ")}</p>
                )}
              </div>

              <div className="actions">

                <button
                  disabled={busy}
                  onClick={() => handleToggleRead(book)}
                >
                  {book.read ? "✓ Read" : "Mark Read"}
                </button>

                {book.read && (
                  <select
                    disabled={busy}
                    value={book.rating ?? ""}
                    onChange={e =>
                      handleRate(book, e.target.value)
                    }
                  >
                    <option value="">Rate</option>

                    {[1, 2, 3, 4, 5].map(rating => (
                      <option key={rating} value={rating}>
                        {rating} ★
                      </option>
                    ))}
                  </select>
                )}

                <button
                  disabled={busy}
                  onClick={() => setEditingBook(book)}
                >
                  Edit
                </button>

                <button
                  disabled={busy}
                  onClick={() => handleDelete(book.id)}
                >
                  Delete
                </button>

              </div>
            </li>
          ))}

        </ul>
      )}

      <section className="actions">

        <button
          disabled={filters.page <= 1 || loading || busy}
          onClick={() =>
            setFilters(previous => ({
              ...previous,
              page: previous.page - 1
            }))
          }
        >
          Previous
        </button>

        <span>
          Page {filters.page} of {totalPages}
          {" — "}
          {total} books
        </span>

        <button
          disabled={
            filters.page >= totalPages || loading || busy
          }
          onClick={() =>
            setFilters(previous => ({
              ...previous,
              page: previous.page + 1
            }))
          }
        >
          Next
        </button>

      </section>

    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginForm />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ReadingList />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
