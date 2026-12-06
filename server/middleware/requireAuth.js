import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

function unauthorized(res) {
    res.set("WWW-Authenticate", "Bearer");

    return res.status(401).json({
        error: "Unauthorized"
    });
}

export default async function requireAuth(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization) {
        return unauthorized(res);
    }

    const parts = authorization.split(" ");

    if (
        parts.length !== 2 ||
        parts[0].toLowerCase() !== "bearer" ||
        !parts[1]
    ) {
        return unauthorized(res);
    }

    let decoded;

    try {
        decoded = jwt.verify(
            parts[1],
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );
    } catch {
        return unauthorized(res);
    }

    if (!mongoose.isObjectIdOrHexString(decoded?.sub)) {
        return unauthorized(res);
    }

    try {
        const user = await User.findById(decoded.sub);

        if (!user) {
            return unauthorized(res);
        }

        req.user = user;

        next();

    } catch (err) {
        next(err);
    }
}