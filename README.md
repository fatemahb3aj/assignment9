# Reading List App - Assignment 11

This project is a continuation of Assignment 10. In this assignment, I added registration, login, user roles and authentication to my Reading List application. Users can now manage their own books, and admins can edit and delete authors.

## Technologies Used

- React, Vite and React Router
- Node.js and Express
- MongoDB and Mongoose
- Docker Compose
- bcrypt and JWT
- JavaScript and CSS

## Features

- Registration, login and logout
- Password hashing and JWT authentication
- Normal user and admin roles
- Protected pages and API routes
- Personal reading lists and statistics
- Add, edit and delete books
- Add authors
- Edit and delete authors as an admin
- Search, filtering, sorting and pagination
- Ratings, tags and reading status
- Error handling and input validation

## File Organisation

```text
assignment9/
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── models/
│   ├── middleware/
│   ├── server.js
│   ├── seed.js
│   ├── seed-admin.js
│   ├── test-api.js
│   ├── api-test-results.txt
│   ├── security-test-results.txt
│   ├── .env.example
│   └── package.json
├── compose.yaml
├── .gitignore
└── README.md
```

The server folder contains the backend, database models, middleware and testing files. The client folder contains the React components, API functions and authentication context.

## Setup and Run

### MongoDB

Run from the main project folder:

```bash
docker compose up -d
```

### Backend

```bash
cd server
npm install
```

Create a `.env` file inside the server folder:

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
JWT_SECRET=your_random_secret
JWT_EXPIRES_IN=1h
SEED_PASSWORD=your_seed_password
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password
```

The JWT secret must have at least 32 characters. To generate one:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Replace the example passwords and secret with your own values.

```bash
npm run seed
npm run seed-admin
npm run dev
```

The seed script clears the old data and creates 2 normal users, 1 admin, 4 authors and 8 books. The seed-admin script creates or updates the admin account.

### Frontend

Open another terminal from the main folder:

```bash
cd client
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173 in the browser.

The backend runs on http://localhost:3000.

The `.env` files and node_modules folders are not committed.

## Database

The database now has three collections: users, authors and books.

Passwords are hashed using bcrypt with cost 12. Each book has an owner ID so users can only manage their own books.

I removed the old unique index using mongosh:

```javascript
db.books.dropIndex("title_1_author_1")
```

The new index includes the title, author and owner.

## Authentication and Middleware

When a user logs in, the server checks the password and creates a JWT using HS256. The frontend sends the token with protected requests.

- requireAuth checks the token and finds the user.
- requireAdmin checks the user's role.
- validateId checks MongoDB IDs.
- requestLogger logs the method, URL, status and duration.

CORS and JSON parsing run before authentication. The error handler is placed after the routes.

I used React Context to manage authentication and React Router to protect pages. The token and user information are stored in localStorage. When the token expires, the user is redirected to the login page.

## API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/me | Authenticated |
| GET | /api/books | Authenticated |
| POST | /api/books | Authenticated |
| GET | /api/books/:id | Owner |
| PUT | /api/books/:id | Owner |
| PATCH | /api/books/:id | Owner |
| DELETE | /api/books/:id | Owner |
| GET | /api/authors | Authenticated |
| GET | /api/authors/:id | Authenticated |
| POST | /api/authors | Authenticated |
| PATCH | /api/authors/:id | Admin |
| DELETE | /api/authors/:id | Admin |
| GET | /api/stats | Authenticated |

## Testing Results

I created a script to test the API automatically using curl.

```bash
node --env-file=.env test-api.js
```

The full curl --include responses are saved in [api-test-results.txt](server/api-test-results.txt).

| Test | Result |
|---|---|
| Registration | 201 |
| Registration with admin role | Role remained user |
| Duplicate email | 409 |
| Invalid registration | 400 |
| Successful login | 200 |
| Wrong password | 401 |
| Unknown email | 401 |
| Get current user | 200 |
| Missing token | 401 |
| Modified token | 401 |
| Expired token | 401 |
| Access another user's book | 404 |
| Create book with another owner | Owner ignored |
| Access own book | 200 |
| Normal user deletes author | 403 |
| Admin deletes author | 204 |
| Admin deletes author with books | 409 |
| CORS preflight | 204 |

The automated tests finished with zero failures.

I also checked the statistics for two different users. One user had 0 books, while the seeded user had 4 books. This showed that the statistics were separated correctly.

## MongoDB and Browser Testing

I checked the database using mongosh:

```javascript
db.users.findOne({}, {passwordHash: 0})
db.books.findOne()
```

The password storage check returned:

```text
hashedPasswordExists: true
plainPasswordExists: false
```

I also checked the Network tab in Chrome. The login, books, authors and statistics preflight requests all returned 204.

Normal users could add authors, but only admins could edit and delete them.

## Security Experiments

### CORS

The normal preflight request returned 204. When authentication ran before CORS in a temporary server, it returned 401. This showed why CORS should run first.

### Password Hashing

| Method | Time |
|---|---|
| SHA-256 | 0.660 ms |
| bcrypt cost 10 | 71.329 ms |
| bcrypt cost 14 | 1120.905 ms |

bcrypt is slower, which makes guessing passwords harder. A higher cost takes more time.

### JWT Modification

I changed the role inside a token without changing its signature. The server returned 401 because the signature was no longer valid.

### Status Codes

401 means authentication is missing or invalid. 403 means the user does not have permission, and 404 is used when a book does not exist or belongs to another user.

### Dummy Hash

I tested wrong passwords and unknown emails five times each. All requests returned 401.

The dummy hash makes the server check a password even when the user does not exist. This helps reduce timing differences, although the times were not exactly the same.

The actual measurements are saved in [security-test-results.txt](server/security-test-results.txt).

### Logout

After logging out, a previously saved token still returned 200. This happens because logout removes the token from the frontend but does not cancel it on the server. A token denylist could solve this problem.

### localStorage and Cookies

Tokens in localStorage can be accessed through an XSS attack. HttpOnly cookies prevent JavaScript from directly reading the token, but they also need protection against CSRF.

## Self-Study

- bcrypt has a 72-byte password limit, so I used Buffer.byteLength to check passwords.
- crypto.randomBytes generates a strong random JWT secret.
- jwt.decode reads the token, while jwt.verify checks its signature and expiration.
- JWT errors include TokenExpiredError, JsonWebTokenError and NotBeforeError.
- WWW-Authenticate: Bearer tells the client which authentication method is required.
- Expired tokens return 401. The default expiration time is one hour.
- Refresh tokens allow users to get new access tokens without logging in again. I did not implement them in this assignment.

## References

- https://github.com/kelektiv/node.bcrypt.js
- https://github.com/auth0/node-jsonwebtoken
- https://nodejs.org/api/crypto.html
- https://www.rfc-editor.org/rfc/rfc6750
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS

## Challenges Faced

- The hardest part was authentication because JWT and bcrypt were new to me. It took me some time to understand how everything worked together.

- Adding book ownership was difficult because I had to change many routes without breaking the previous functionality.

- Connecting the login system with the frontend was confusing, especially when working with React Context and protected routes.

- I had problems with admin login and expired tokens, and sometimes it was difficult to understand where the problem was coming from.

- Testing took longer than I expected because there were many different cases to check.

## What I Learned

I learned how to add authentication to a full stack application, protect user data and give different permissions to users.

I also learned more about middleware, JWT, password hashing and how the frontend communicates with a protected backend.

This assignment was harder than the previous one, but it helped me understand how login and security work in real websites.

## Version Control

I continued using my Assignment 9 repository and created the assignment10-final tag before starting this assignment.

I used separate commits to keep track of my progress.