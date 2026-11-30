import { useState } from "react";

const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other"
];

const EMPTY_FORM = {
  title: "",
  author: "",
  genre: "fiction",
  year: new Date().getFullYear(),
  read: false,
  rating: "",
  tags: ""
};

export default function BookForm({
  onSubmit,
  initialData = null,
  onCancel = null,
  authors = [],
  busy = false
}) {
  const [form, setForm] = useState(
    initialData
      ? {
          title: initialData.title,
          author: initialData.author?.id || "",
          genre: initialData.genre,
          year: initialData.year,
          read: initialData.read,
          rating: initialData.rating ?? "",
          tags: initialData.tags?.join(", ") || ""
        }
      : { ...EMPTY_FORM }
  );

  const [error, setError] = useState("");

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm(prev => {
      const next = {
        ...prev,
        [name]: type === "checkbox" ? checked : value
      };

      if (name === "read" && !checked) {
        next.rating = "";
      }

      return next;
    });

    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (busy) return;

    setError("");

    const tags = form.tags
      .split(",")
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag !== "");

    if (!form.title.trim()) {
      setError("Title is required");
      return;
    }

    if (!form.author) {
      setError("Please select an author");
      return;
    }

    if (tags.length > 5) {
      setError("You can add at most 5 tags");
      return;
    }

    if (tags.some(tag => tag.length > 20)) {
      setError("Each tag must have at most 20 characters");
      return;
    }

    const payload = {
      title: form.title.trim(),
      author: form.author,
      genre: form.genre,
      year: Number(form.year),
      read: Boolean(form.read),
      rating: form.read && form.rating !== ""
        ? Number(form.rating)
        : null,
      tags: tags
    };

    const success = await onSubmit(payload);

    if (success && !initialData) {
      setForm({ ...EMPTY_FORM });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="book-form">

      {error && <p className="error">{error}</p>}

      <input
        name="title"
        placeholder="Title"
        value={form.title}
        onChange={handleChange}
        maxLength={100}
        disabled={busy}
        required
      />

      <select
        name="author"
        value={form.author}
        onChange={handleChange}
        disabled={busy}
        required
      >
        <option value="">Select author</option>

        {authors.map(author => (
          <option key={author.id} value={author.id}>
            {author.name}
          </option>
        ))}
      </select>

      <select
        name="genre"
        value={form.genre}
        onChange={handleChange}
        disabled={busy}
      >
        {GENRES.map(genre => (
          <option key={genre} value={genre}>
            {genre}
          </option>
        ))}
      </select>

      <input
        name="year"
        type="number"
        value={form.year}
        onChange={handleChange}
        min={1000}
        max={new Date().getFullYear()}
        disabled={busy}
        required
      />

      <input
        name="tags"
        placeholder="Tags separated by commas"
        value={form.tags}
        onChange={handleChange}
        disabled={busy}
      />

      <label>
        <input
          name="read"
          type="checkbox"
          checked={form.read}
          onChange={handleChange}
          disabled={busy}
        />
        Read
      </label>

      {form.read && (
        <select
          name="rating"
          value={form.rating}
          onChange={handleChange}
          disabled={busy}
        >
          <option value="">No rating</option>

          {[1, 2, 3, 4, 5].map(rating => (
            <option key={rating} value={rating}>
              {rating} ★
            </option>
          ))}
        </select>
      )}

      <button
        type="submit"
        disabled={busy || authors.length === 0}
      >
        {busy
          ? "Please wait..."
          : initialData
            ? "Save"
            : "Add Book"}
      </button>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      )}

    </form>
  );
}