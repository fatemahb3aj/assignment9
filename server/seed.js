import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);

        await Author.init();
        await Book.init();

        await Book.deleteMany({});
        await Author.deleteMany({});

        const authors = await Author.create([
            { name: "J.R.R. Tolkien", born: 1892 },
            { name: "George Orwell", born: 1903 },
            { name: "Stephen Hawking", born: 1942 },
            { name: "Jane Austen", born: 1775 }
        ]);

        await Book.create([
            {
                title: "The Hobbit",
                author: authors[0]._id,
                year: 1937,
                genre: "fantasy",
                read: true,
                rating: 5,
                tags: ["adventure", "magic"]
            },
            {
                title: "The Lord of the Rings",
                author: authors[0]._id,
                year: 1954,
                genre: "fantasy",
                read: true,
                rating: 5,
                tags: ["adventure"]
            },
            {
                title: "1984",
                author: authors[1]._id,
                year: 1949,
                genre: "fiction",
                read: true,
                rating: 4,
                tags: ["dystopia"]
            },
            {
                title: "Animal Farm",
                author: authors[1]._id,
                year: 1945,
                genre: "fiction",
                read: false
            },
            {
                title: "A Brief History of Time",
                author: authors[2]._id,
                year: 1988,
                genre: "science",
                read: true,
                rating: 4
            },
            {
                title: "The Universe in a Nutshell",
                author: authors[2]._id,
                year: 2001,
                genre: "science",
                read: false
            },
            {
                title: "Pride and Prejudice",
                author: authors[3]._id,
                year: 1813,
                genre: "fiction",
                read: true,
                rating: 5
            },
            {
                title: "Emma",
                author: authors[3]._id,
                year: 1815,
                genre: "fiction",
                read: false
            }
        ]);

        console.log("Seed completed");
        console.log("4 authors and 8 books added");

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seed();