import mongoose from "mongoose";
import { transformJSON } from "./shared.js";

const authorSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100,
        unique: true
    },
    born: {
        type: Number,
        min: 1000,
        max: new Date().getFullYear(),
        validate: Number.isInteger
    }
}, {
    timestamps: true,
    toJSON: {
        transform: transformJSON
    }
});

const Author = mongoose.model("Author", authorSchema);

export default Author;