const mongoose = require("mongoose");

const fallSchema = new mongoose.Schema({
    elderlyId: { 
        type: mongoose.Schema.Types.ObjectId, ref: "Elderly", required: true 
    },
    detectedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["person", "fall", "-", "inactivity","noperson"], default: "-" },
    frameCount: { type: Number, default: 0 },
    fallsInFrame: { type: Number, default: 0 },
    imageBase64: { type: String },
    falseAlert: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model("Fall", fallSchema);