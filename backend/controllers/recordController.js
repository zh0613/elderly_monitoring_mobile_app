const ElderlyRecord = require("../models/Record");

exports.createRecord = async (req, res) => {
    try {
        const record = new ElderlyRecord(req.body);
        const saved = await record.save();
        res.status(201).json(saved);
        console.log("saved",saved);
    } catch (err) {
        res.status(400).json({ error: err.message });
        console.log("error",err);
    }
};

exports.getRecordByElderlyId = async (req, res) => {
    try {
        console.log("Fetching record for elderlyId:", req.params.elderlyId);
        const record = await ElderlyRecord.findOne({ elderlyId: req.params.elderlyId });
        console.log("Fetched record:", record);
        if (!record) return res.status(404).json({ message: "Record not found" });
        res.json(record);
        console.log("record",record);
    } catch (err) {
        res.status(500).json({ error: err.message });
        console.log("error",err);
    }
};



exports.deleteItem = async (req, res) => {
    try {
        const { elderlyId, section, itemId } = req.params;

        const sectionPaths = {
        personal: "personalDetails",
        doctorsNotes: "doctorsNotes",
        prescriptions: "prescriptions",
        };

        const path = sectionPaths[section];
        if (!path) {
        return res.status(400).json({ message: "Invalid section" });
        }

        const updated = await ElderlyRecord.findOneAndUpdate(
        { elderlyId },
        { $pull: { [path]: { _id: itemId } } }, 
        { new: true }
        );

        if (!updated) {
        return res.status(404).json({ message: "Record not found" });
        }

        res.json({ message: `${section} item deleted`, record: updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updateRecord = async (req, res) => {
    try {
        const { elderlyId } = req.params;
        const { field, value } = req.body; 
        const updateQuery = { $push: { [field]: value } };

        const updated = await ElderlyRecord.findOneAndUpdate(
        { elderlyId },
        updateQuery,
        { new: true }
        );

        if (!updated) return res.status(404).json({ message: "Record not found" });
        res.json(updated);

    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};