import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import jwt from "jsonwebtoken";

const base = "http://localhost:" + (process.env.PORT || 3000);
const log = [];
let failures = 0;

const password = "TemporaryTest123!";
const email = `api-test-${Date.now()}@example.com`;

function test(name, method, path, expected, body, token, extra = []) {
  const args = [
    "--include",
    "--silent",
    "--show-error",
    "--max-time", "15",
    "-X", method,
    base + path,
    ...extra
  ];

  if (body !== undefined) {
    args.push(
      "-H", "Content-Type: application/json",
      "--data-binary", JSON.stringify(body)
    );
  }

  if (token) {
    args.push("-H", `Authorization: Bearer ${token}`);
  }

  const result = spawnSync("curl.exe", args, {
    encoding: "utf8",
    windowsHide: true
  });

  if (result.error || result.status !== 0) {
    throw new Error(result.error?.message || result.stderr);
  }

  const raw = result.stdout;
  const status = Number(raw.match(/HTTP\/\S+ (\d+)/)?.[1]);
  const split = raw.search(/\r?\n\r?\n/);

  let data;

  try {
    data = JSON.parse(raw.slice(split).trim());
  } catch {
    data = null;
  }

  const passed = status === expected;

  if (!passed) failures++;

  const safe = raw
    .replace(/("token"\s*:\s*")[^"]+/g, "$1[REDACTED]")
    .replace(/("passwordHash"\s*:\s*")[^"]+/g, "$1[REDACTED]");

  const line =
    `${passed ? "PASS" : "FAIL"}: ${name} ` +
    `(expected ${expected}, got ${status})`;

  console.log(line);
  log.push(`${line}\n${method} ${path}\n${safe}`);

  return data;
}

function check(name, ok) {
  if (!ok) failures++;

  const line = `${ok ? "PASS" : "FAIL"}: ${name}`;

  console.log(line);
  log.push(line);
}

try {
  const registered = test(
    "Register with attempted admin role",
    "POST", "/api/auth/register", 201,
    { email, password, role: "admin" }
  );

  check(
    "Registration ignores role and hides password hash",
    registered?.role === "user" &&
    !("passwordHash" in registered) &&
    !("password" in registered)
  );

  test(
    "Duplicate registration",
    "POST", "/api/auth/register", 409,
    { email, password }
  );

  test(
    "Invalid registration",
    "POST", "/api/auth/register", 400,
    { email: "invalid", password: "short" }
  );

  const login = test(
    "Login",
    "POST", "/api/auth/login", 200,
    { email, password }
  );

  const wrong = test(
    "Wrong password",
    "POST", "/api/auth/login", 401,
    { email, password: "wrong-password" }
  );

  const unknown = test(
    "Unknown email",
    "POST", "/api/auth/login", 401,
    {
      email: `unknown-${email}`,
      password: "wrong-password"
    }
  );

  check(
    "Same login error",
    JSON.stringify(wrong) === JSON.stringify(unknown)
  );

  const token = login?.token;

  if (!token) {
    throw new Error("Test login failed");
  }

  test(
    "Current user",
    "GET", "/api/me", 200,
    undefined, token
  );

  test("Missing token", "GET", "/api/me", 401);

  const parts = token.split(".");

  parts[1] = Buffer.from(
    JSON.stringify({
      ...jwt.decode(token),
      role: "admin"
    })
  ).toString("base64url");

  test(
    "Tampered role",
    "GET", "/api/me", 401,
    undefined, parts.join(".")
  );

  const expired = jwt.sign(
    { sub: login.user.id, role: "user" },
    process.env.JWT_SECRET,
    { algorithm: "HS256", expiresIn: -1 }
  );

  test(
    "Expired token",
    "GET", "/api/me", 401,
    undefined, expired
  );

  const other = test(
    "Seeded user login",
    "POST", "/api/auth/login", 200,
    {
      email: "user1@example.com",
      password: process.env.SEED_PASSWORD
    }
  );

  const admin = test(
    "Admin login",
    "POST", "/api/auth/login", 200,
    {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD
    }
  );

  if (!other?.token || !admin?.token) {
    throw new Error("Seeded or admin login failed");
  }

  const books = test(
    "Seeded user books",
    "GET", "/api/books", 200,
    undefined, other.token
  );

  const authors = test(
    "List authors",
    "GET", "/api/authors", 200,
    undefined, token
  );

  if (!books?.length || !authors?.length) {
    throw new Error("Seeded books or authors missing");
  }

  test(
    "Other user book hidden",
    "GET", `/api/books/${books[0].id}`, 404,
    undefined, token
  );

  const book = test(
    "Create book with spoofed owner",
    "POST", "/api/books", 201,
    {
      title: `API test ${Date.now()}`,
      author: authors[0].id,
      year: 2020,
      genre: "fiction",
      owner: other.user.id
    },
    token
  );

  check(
    "Owner spoof ignored",
    book?.owner === login.user.id
  );

  if (book?.id) {
    test(
      "Other user cannot access new book",
      "GET", `/api/books/${book.id}`, 404,
      undefined, other.token
    );

    test(
      "Owner can access new book",
      "GET", `/api/books/${book.id}`, 200,
      undefined, token
    );

    test(
      "Clean up test book",
      "DELETE", `/api/books/${book.id}`, 204,
      undefined, token
    );
  }

  const author = test(
    "Create temporary author",
    "POST", "/api/authors", 201,
    { name: `API Test ${Date.now()}` },
    token
  );

  if (author?.id) {
    test(
      "Normal user cannot delete author",
      "DELETE", `/api/authors/${author.id}`, 403,
      undefined, token
    );

    test(
      "Admin deletes temporary author",
      "DELETE", `/api/authors/${author.id}`, 204,
      undefined, admin.token
    );
  }

  const stats1 = test(
    "Test user stats",
    "GET", "/api/stats", 200,
    undefined, token
  );

  const stats2 = test(
    "Seeded user stats",
    "GET", "/api/stats", 200,
    undefined, other.token
  );

  check(
    "Different user statistics",
    stats1?.total === 0 && stats2?.total > 0
  );

  test(
    "CORS preflight",
    "OPTIONS", "/api/books", 204,
    undefined, undefined,
    [
      "-H", "Origin: http://localhost:5173",
      "-H", "Access-Control-Request-Method: POST",
      "-H", "Access-Control-Request-Headers: authorization,content-type"
    ]
  );

} catch (error) {
  failures++;
  log.push(`ERROR: ${error.message}`);
  console.error(error.message);

} finally {
  log.push(`Failures: ${failures}`);

  writeFileSync(
    "api-test-results.txt",
    log.join("\n\n")
  );

  console.log(
    `Finished. Failures: ${failures}. See api-test-results.txt`
  );

  process.exitCode = failures ? 1 : 0;
}