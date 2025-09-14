const Fall = require("../models/Fall");

exports.createFall = async (req, res) => {
    try {
        const { elderlyId, status, frameCount, fallsInFrame, imageBase64 } = req.body;

        const fall = new Fall({
            elderlyId,
            status,
            frameCount,
            fallsInFrame,
            imageBase64 
        });

        await fall.save();
        console.log("fall", fall);
        res.status(201).json(fall);
    } catch (err) {
        res.status(500).json({ error: "Failed to create fall record", details: err.message });
        console.log("infall", err);
    }
};

exports.getFallsByElderly = async (req, res) => {
    try {
        const { elderlyId } = req.params;

        const falls = await Fall.find({ elderlyId })
        .populate({
            path: "elderlyId",
            populate: {
            path: "userId",
            select: "fullname email"
            }
        })
        .sort({ detectedAt: -1 }); 

        const result = falls.map(fall => ({
        _id: fall._id,
        detectedAt: fall.detectedAt,
        status: fall.status,
        frameCount: fall.frameCount,
        fallsInFrame: fall.fallsInFrame,
        imageBase64: fall.imageBase64,
        falseAlert: fall.falseAlert,
        elderlyId: {
            _id: fall.elderlyId._id,
            fullname: fall.elderlyId.userId.fullname,
            email: fall.elderlyId.userId.email
        }
        }));

        res.json(result);
    } catch (err) {
        console.error("Error fetching falls:", err);
        res.status(500).json({ error: "Failed to fetch falls" });
    }
};

exports.markFalseAlert = async (req, res) => {
    try {
        const { fallId } = req.params;
        const { falseAlert } = req.body;

        const updated = await Fall.findByIdAndUpdate(
            fallId,
            { falseAlert },
            { new: true }
            ).populate({
            path: "elderlyId",
            populate: { path: "userId", select: "fullname" }
        });

        console.log("Updated fall record:", updated);

        if (!updated) {
        return res.status(404).json({ message: "Fall record not found" });
        }

        res.json(updated);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};