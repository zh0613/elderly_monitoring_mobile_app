const mongoose = require("mongoose");

const caregiverSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedElderly: [{ type: mongoose.Schema.Types.ObjectId, ref: "Elderly" }]
}, { timestamps: true });

module.exports = mongoose.model("Caregiver", caregiverSchema);
