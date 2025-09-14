const mongoose = require("mongoose");

//TODO
//can accept multiple caregiver
const elderlySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    locationFunction: { type: Boolean, default: true },  
    caregiverId: { type: mongoose.Schema.Types.ObjectId, ref: "Caregiver" }
}, { timestamps: true });

module.exports = mongoose.model("Elderly", elderlySchema);
