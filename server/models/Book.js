import mongoose from "mongoose";
import { genres, transformJSON } from "./shared.js";

const bookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Author",
        required: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    year: {
        type: Number,
        required: true,
        min: 1000,
        max: new Date().getFullYear(),
        validate: Number.isInteger
    },
    genre: {
        type: String,
        enum: genres,
        default: "other"
    },
    read: {
        type: Boolean,
        default: false
    },
    rating: {
        type: Number,
        default: null,
        min: 1,
        max: 5,
        validate: {
            validator: function(value) {
                if (value === null) {
                    return true;
                }

                return this.read === true && Number.isInteger(value);
            },
            message: "Rating must be an integer from 1 to 5 and the book must be read"
        }
    },
    tags: {
        type: [{
            type: String,
            trim: true,
            lowercase: true,
            minlength: 1,
            maxlength: 20
        }],
        default: [],
        validate: {
            validator: function(value) {
                return value.length <= 5;
            },
            message: "A book can have at most 5 tags"
        }
    }
}, {
    timestamps: true,
    strict: true,
    toJSON: {
        transform: transformJSON
    }
});
bookSchema.index(
    { title: 1, author: 1, owner: 1 },
    {
        unique: true,
        collation: {
            locale: "en",
            strength: 2
        }
    }
);

const Book = mongoose.model("Book", bookSchema);

export default Book;