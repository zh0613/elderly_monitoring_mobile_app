const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema({
    elderlyId: { type: mongoose.Schema.Types.ObjectId, ref: "Elderly", required: true },
    type: { type: String, enum: ["medication", "appointment", "habit"], required: true },
    name: { type: String, required: true }, 
    description: { type: String },

    time: { type: String }, 
    daysOfWeek: { type: [String], enum: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] }, 
    date: { type: Date }, 

    repeat: { type: Boolean, default: true },
    notifyBeforeMinutes: { type: Number, default: 0 },

    isActive: { type: Boolean, default: true },
     status: { type: String, enum: ["pending", "complete", "missed"], default: "pending" }
}, { timestamps: true });

module.exports = mongoose.model("Reminder", reminderSchema);
