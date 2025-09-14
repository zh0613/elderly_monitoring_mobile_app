const mongoose = require("mongoose");

const VitalSchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    bloodPressure: String,
    heartRate: Number,
    bloodSugar: Number,
    weight: Number,
    others: String
});

const DoctorNoteSchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    doctorName: String,
    visitReason: String,
    notes: String,
    diagnosis: String
});

const PrescriptionSchema = new mongoose.Schema({
    date: { type: Date, default: Date.now },
    medicationName: String,
    dosage: String,
    frequency: String,
    duration: String,
    instructions: String
});

const ElderlyRecordSchema = new mongoose.Schema({
    elderlyId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },

    personalDetails: {
        conditions: [String],
        allergies: [String],
        vitals: [VitalSchema]
    },

    doctorsNotes: [DoctorNoteSchema],
    prescriptions: [PrescriptionSchema],

});


module.exports = mongoose.model("Record", ElderlyRecordSchema);