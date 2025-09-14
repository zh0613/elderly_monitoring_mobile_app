
const Reminder = require("../models/Reminder");

exports.showReminders = async (req, res) => {
    try {
        const reminders = await Reminder.find({ 
            elderlyId: req.params.elderlyId,
        });
        res.json(reminders);
        console.log("Fetched reminders:", reminders);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.addReminder = async (req, res) => {
    try {
        const reminder = new Reminder({ ...req.body });
        await reminder.save();
        console.log("Reminder object:", {
            _id: reminder._id,
            elderlyId: reminder.elderlyId,
            type: reminder.type,
            name: reminder.name,
            description: reminder.description,
            time: reminder.time,
            date: reminder.date,
            repeat: reminder.repeat,
            notifyBeforeMinutes: reminder.notifyBeforeMinutes,
            isActive: reminder.isActive
        });
        res.status(201).json(reminder);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.deleteReminder = async (req, res) => {
    try {
        const deleted = await Reminder.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ error: "Reminder not found" });
        res.json({ message: "Reminder deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


exports.updateReminder = async (req, res) => {
    try {
        const updated = await Reminder.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        if (!updated) return res.status(404).json({ error: "Reminder not found" });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.markComplete = async (req, res) => {
    try {
        const { reminderId } = req.params;
        const updated = await Reminder.findByIdAndUpdate(
        reminderId,
        { status: "complete" },
        { new: true }
        );

        if (!updated) return res.status(404).json({ message: "Reminder not found" });
        res.json(updated);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};



