import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import express from "express";
import cors from "cors";
import { genres } from "./models/shared.js";
import User from "./models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import requireAuth from "./middleware/requireAuth.js";

const app = express();
const port = process.env.PORT || 3000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters");
  process.exit(1);
}

app.use(cors({
  origin: clientOrigin,
  exposedHeaders: ["X-Total-Count"]
}));

app.use(express.json());
const dummyHash = await bcrypt.hash("dummy-password", 12);
function isRepeated(val) {
  return Array.isArray(val);
}

function isValidObjectId(id) {
  return mongoose.isObjectIdOrHexString(id);
}

function handleDatabaseError(err, res, next) {
  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: "Validation failed",
      details: Object.values(err.errors).map(error => error.message)
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      error: "Invalid value"
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      error: "Duplicate entry"
    });
  }

  next(err);
}

async function authorExists(id) {
  if (!isValidObjectId(id)) {
    return false;
  }

  return Boolean(await Author.exists({ _id: id }));
}

function getBookFields(body) {
  const fields = {};

  const allowed = [
    "title",
    "author",
    "year",
    "genre",
    "read",
    "rating",
    "tags"
  ];

  for (const field of allowed) {
    if (body[field] !== undefined) {
      fields[field] = body[field];
    }
  }

  return fields;
}

// Register a new user

app.post("/api/auth/register", async (req, res, next) => {
    try {
        const { email, password } = req.body ?? {};

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                error: "Email and password are required"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                error: "Invalid email"
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                error: "Password must have at least 8 characters and at most 72 bytes"
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            email: cleanEmail,
            passwordHash
        });

        res.status(201).json(user);

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                error: "Email already exists"
            });
        }

        handleDatabaseError(err, res, next);
    }
});

// Login

app.post("/api/auth/login", async (req, res, next) => {
    try {
        const { email, password } = req.body ?? {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Email and password are required"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: cleanEmail
        }).select("+passwordHash");

        const passwordHash = user
            ? user.passwordHash
            : dummyHash;

        const passwordMatches = await bcrypt.compare(
            password,
            passwordHash
        );

        if (
            !user ||
            !passwordMatches ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            res.set("WWW-Authenticate", "Bearer");

            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                sub: user.id,
                role: user.role
            },
            JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: JWT_EXPIRES_IN
            }
        );

        res.json({
            token,
            user
        });

    } catch (err) {
        next(err);
    }
});

// Get the signed in user

app.get("/api/me", requireAuth, (req, res) => {
    res.json(req.user);
});

// Protect API routes

app.use("/api/books", requireAuth);
app.use("/api/authors", requireAuth);
app.use("/api/stats", requireAuth);

// Author routes

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    res.json(authors);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

app.get("/api/authors/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    res.json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    const author = await Author.create({
      name: req.body.name,
      born: req.body.born
    });

    res.status(201)
      .location(`/api/authors/${author.id}`)
      .json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

app.patch("/api/authors/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    if (req.body.name !== undefined) {
      author.name = req.body.name;
    }

    if (req.body.born !== undefined) {
      author.born = req.body.born;
    }

    await author.save();

    res.json(author);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

app.delete("/api/authors/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const bookExists = await Book.exists({
      author: author._id
    });

    if (bookExists) {
      return res.status(409).json({
        error: "Cannot delete an author who has books"
      });
    }

    await author.deleteOne();

    res.status(204).send();
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Get books with filters, sorting and pagination

app.get("/api/books", async (req, res, next) => {
  try {
    const {
      genre,
      read,
      author,
      tag,
      q,
      sort,
      order,
      limit,
      page
    } = req.query;

    const values = [
      genre, read, author, tag, q,
      sort, order, limit, page
    ];

    if (values.some(isRepeated)) {
      return res.status(400).json({
        error: "Repeated query parameter"
      });
    }

    const filter = {};

    if (genre !== undefined) {
      if (!genres.includes(genre)) {
        return res.status(400).json({
          error: "Invalid genre"
        });
      }

      filter.genre = genre;
    }

    if (read !== undefined) {
      if (read !== "true" && read !== "false") {
        return res.status(400).json({
          error: "Invalid read value"
        });
      }

      filter.read = read === "true";
    }

    if (author !== undefined) {
      if (!isValidObjectId(author)) {
        return res.status(400).json({
          error: "Invalid author"
        });
      }

      filter.author = author;
    }

    if (tag !== undefined) {
      if (!tag.trim()) {
        return res.status(400).json({
          error: "Invalid tag"
        });
      }

      filter.tags = tag.trim().toLowerCase();
    }

    if (q !== undefined && q.trim()) {
      const text = q.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const regex = new RegExp(text, "i");

      const matchingAuthors = await Author.find({
        name: regex
      }).select("_id");

      filter.$or = [
        { title: regex },
        {
          author: {
            $in: matchingAuthors.map(a => a._id)
          }
        }
      ];
    }

    const sortBy = sort ?? "createdAt";
    const direction = order ?? "asc";

    const allowedSort = [
      "title",
      "year",
      "rating",
      "createdAt"
    ];

    if (!allowedSort.includes(sortBy)) {
      return res.status(400).json({
        error: "Invalid sort"
      });
    }

    if (!["asc", "desc"].includes(direction)) {
      return res.status(400).json({
        error: "Invalid order"
      });
    }

    if (
      (page !== undefined && !/^\d+$/.test(page)) ||
      (limit !== undefined && !/^\d+$/.test(limit))
    ) {
      return res.status(400).json({
        error: "Invalid page or limit"
      });
    }

    const pageNum = page === undefined ? 1 : Number(page);
    const limitNum = limit === undefined ? 10 : Number(limit);

    if (
      !Number.isSafeInteger(pageNum) ||
      pageNum < 1 ||
      !Number.isSafeInteger(limitNum) ||
      limitNum < 1 ||
      limitNum > 50 ||
      !Number.isSafeInteger((pageNum - 1) * limitNum)
    ) {
      return res.status(400).json({
        error: "Invalid page or limit"
      });
    }

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate("author")
        .sort({
          [sortBy]: direction === "asc" ? 1 : -1,
          _id: 1
        })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),

      Book.countDocuments(filter)
    ]);

    res.set("X-Total-Count", String(total));
    res.json(books);

  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Get one book

app.get("/api/books/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid id"
      });
    }

    const book = await Book.findById(req.params.id)
      .populate("author");

    if (!book) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Add a book

app.post("/api/books", async (req, res, next) => {
  try {
    const fields = getBookFields(req.body);

    if (!(await authorExists(fields.author))) {
      return res.status(400).json({
        error: "Invalid author"
      });
    }

    const book = await Book.create(fields);

    await book.populate("author");

    res.status(201)
      .location(`/api/books/${book.id}`)
      .json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Replace a book

app.put("/api/books/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid id"
      });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    const fields = getBookFields(req.body);

    if (!(await authorExists(fields.author))) {
      return res.status(400).json({
        error: "Invalid author"
      });
    }

    book.title = fields.title;
    book.author = fields.author;
    book.year = fields.year;
    book.genre = fields.genre === undefined ? "other" : fields.genre;
    book.read = fields.read === undefined ? false : fields.read;
    book.rating = fields.rating === undefined ? null : fields.rating;
    book.tags = fields.tags === undefined ? [] : fields.tags;

    await book.save();
    await book.populate("author");

    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Update a book

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid id"
      });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    const fields = getBookFields(req.body);

    if (fields.author !== undefined) {
      if (!(await authorExists(fields.author))) {
        return res.status(400).json({
          error: "Invalid author"
        });
      }
    }

    book.set(fields);

    await book.save();
    await book.populate("author");

    res.json(book);
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Delete a book

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid id"
      });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    await book.deleteOne();

    res.status(204).send();
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Statistics

app.get("/api/stats", async (req, res, next) => {
  try {
    const books = await Book.find();

    const total = books.length;
    const read = books.filter(book => book.read).length;
    const unread = total - read;

    const rated = books.filter(
      book => book.read && book.rating !== null
    );

    const averageRating = rated.length === 0
      ? null
      : rated.reduce((sum, book) => sum + book.rating, 0)
        / rated.length;

    const byGenre = {};

    for (const book of books) {
      byGenre[book.genre] = (byGenre[book.genre] || 0) + 1;
    }

    res.json({
      total,
      read,
      unread,
      averageRating,
      byGenre
    });
  } catch (err) {
    handleDatabaseError(err, res, next);
  }
});

// Test error route

app.get("/api/crash", async (req, res, next) => {
  try {
    throw new Error("Test crash");
  } catch (err) {
    next(err);
  }
});

// Unknown API routes

app.use("/api", (req, res) => {
  res.status(404).json({
    error: "Not found"
  });
});

// Invalid JSON

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400) {
    return res.status(400).json({
      error: "Invalid JSON"
    });
  }

  next(err);
});

// Server errors

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    error: "Something went wrong"
  });
});

// Connect to MongoDB and start server

async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });

    await Author.init();
    await Book.init();
    await User.init();

    console.log("Connected to MongoDB");

    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
}

startServer();