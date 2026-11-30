# Reading List App - Assignment 10

This project is a continuation of Assignment 9. The main goal of this assignment was to connect the Reading List application to MongoDB and improve the backend and frontend.

## Technologies Used

- React and Vite
- Node.js and Express
- MongoDB and Mongoose
- Docker Compose
- JavaScript and CSS

## Features

- Add, edit and delete books
- Add and delete authors
- Select an author when adding a book
- Mark books as read or unread
- Rate books and add tags
- Search, filter and sort books
- Pagination
- Display reading statistics
- Store data in MongoDB
- Handle invalid inputs and errors

## File Organisation

```text
assignment9/
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── authors.js
│   │   │   ├── books.js
│   │   │   └── request.js
│   │   ├── components/
│   │   │   ├── BookForm.jsx
│   │   │   └── StatsPanel.jsx
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── models/
│   │   ├── Author.js
│   │   ├── Book.js
│   │   └── shared.js
│   ├── server.js
│   ├── seed.js
│   ├── .env.example
│   └── package.json
├── compose.yaml
├── .gitignore
└── README.md
```

The server folder contains the backend code, database models and API routes.

The client folder contains the React components and API functions used to communicate with the backend.

The compose.yaml file is used to run MongoDB and seed.js is used to add initial data to the database.

## Setup and Run

### Start MongoDB

Run from the main project folder

```bash
docker compose up -d
```

### Backend

```bash
cd server
npm install
```

Create a .env file inside the server folder

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
```

Run the seed script and start the server

```bash
npm run seed
npm run dev
```

### Frontend

Open a new terminal from the main project folder

```bash
cd client
npm install
```

Create a .env file inside the client folder

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend

```bash
npm run dev
```

Open http://localhost:5173 in the browser.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/books | Get all books |
| GET | /api/books/:id | Get one book |
| POST | /api/books | Add a book |
| PUT | /api/books/:id | Replace a book |
| PATCH | /api/books/:id | Update a book |
| DELETE | /api/books/:id | Delete a book |
| GET | /api/authors | Get all authors |
| GET | /api/authors/:id | Get one author |
| POST | /api/authors | Add an author |
| PATCH | /api/authors/:id | Update an author |
| DELETE | /api/authors/:id | Delete an author |
| GET | /api/stats | Get statistics |

## Filtering and Pagination

Books can be filtered by genre, read status, author and tags. Users can also search for books and change the sorting order.

Pagination was added so the user can choose how many books to display on each page. The total number of matching books is returned using the X-Total-Count header.

## Database

MongoDB contains two collections called authors and books. Each book is connected to an author using an ObjectId.

Mongoose is used to create models and validate the data. Populate is used to display author information together with the book.

The database is stored in a Docker volume so the data is not lost when the container stops.

## Testing Results

I tested the database connection and checked the initial data using mongosh.

The database contained 4 authors and 8 books.

I also tested the following endpoints in the browser.

- /api/authors returned 4 authors
- /api/books returned 8 books with author information
- /api/stats returned the correct reading statistics

The statistics result was

```json
{
  "total": 8,
  "read": 5,
  "unread": 3,
  "averageRating": 4.6,
  "byGenre": {
    "fantasy": 2,
    "fiction": 4,
    "science": 2
  }
}
```

## Challenges Faced

- Setting up MongoDB with Docker was a little confusing at first because I was not familiar with containers and database connections.

- Replacing the old storage system with MongoDB required changing most of the backend routes and removing the old storage and validation files.

- Working with ObjectIds instead of normal numeric IDs was something new for me.

- Connecting books with authors was challenging because authors were previously stored as normal text.

- Updating the frontend was also a challenge because the data returned from the backend had changed. I had to update the book form, API functions and the main page.

- Working with multiple terminals sometimes caused confusion about which folder I was in and which command I needed to run.

## What I Learned

During this assignment I learned how to connect MongoDB to an Express server and how to create models using Mongoose.

I also learned how to connect different collections, validate data, handle errors and implement pagination.

This assignment helped me understand how the frontend, backend and database work together in a full stack application.

## Version Control

I continued working on my Assignment 9 repository and created the assignment9-final tag before starting the new changes.

I used separate commits while working on the database, backend and frontend to keep track of my progress.