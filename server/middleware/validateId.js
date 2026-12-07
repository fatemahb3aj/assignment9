import mongoose from "mongoose";

export default function validateId(req, res, next) {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        return res.status(400).json({
            error: "Invalid id"
        });
    }

    next();
}