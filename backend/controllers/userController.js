const Caregiver = require("../models/Caregiver");
const Elderly = require("../models/Elderly");
const User = require("../models/User");

exports.getUserData =async (req, res) => {
    try {
        const userId = req.params.id;

        const user = await User.findById(userId).select("-passwordHash"); 
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        let extraData = {};
        if (user.role === "elderly") {
            extraData = await Elderly.findOne({ userId }).populate("caregiverId", "userId");
        } else if (user.role === "caregiver") {
            extraData = await Caregiver.findOne({ userId }).populate("assignedElderly");
        }

        console.log("User data retrieved:", {
            ...user.toObject(),
            extraData: extraData || {}
        });

    return res.json({
        ...user.toObject(),
        extraData: extraData || {}
        });

    } catch (err) {
        console.error("Error in getUserData:", err);
        res.status(500).json({ message: "Server error", error: err.message });
        }
}

exports.updateUser = async (req, res) => {
    try {
        const userId = req.params.id; // e.g. /api/users/:id
        const updates = req.body;

        const updatedUser = await User.findByIdAndUpdate(
        userId,
        updates,
        { new: true } 
        );

        if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
        }

        res.json(updatedUser);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
};

exports.updateUserLocation = async (req, res) => {
    try {
        const { id } = req.params; 
        const { latitude, longitude } = req.body;

        

        const elderly = await Elderly.findOne({ userId: id });
        if (!elderly) {
            return res.status(404).json({ message: "Elderly not found" });
        }

        elderly.latitude = latitude;
        elderly.longitude = longitude;

        await elderly.save();
        

        res.json({ message: "Location updated successfully", elderly });
    } catch (err) {
        console.error("Error updating location:", err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
};

exports.updateLocationFunction = async (req, res) => {
  try {
    const { userId } = req.body; // user ID from authData._id
    const { enabled } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }
    if (enabled === undefined) {
      return res.status(400).json({ error: "enabled field is required" });
    }

    // Find the elderly record corresponding to this user
    const elderly = await Elderly.findOneAndUpdate(
      { userId },          // find by userId
      { locationFunction: enabled }, 
      { new: true }        // return the updated document
    );

    if (!elderly) {
      return res.status(404).json({ error: "Elderly not found" });
    }

    res.json({
      message: "Location function updated successfully",
      elderly,
    });
  } catch (err) {
    console.error("Error updating location function:", err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getElderlyLocation = async (req, res) => {
    try {
        const { caregiverId, elderlyId } = req.params;

        const caregiver = await Caregiver.findById(caregiverId);
        if (!caregiver) {
            return res.status(404).json({ message: "Caregiver not found" });
        }

        if (!caregiver.assignedElderly.includes(elderlyId)) {
            return res.status(403).json({ message: "Not authorized to access this elderly" });
        }

        const elderly = await Elderly.findById(elderlyId);
        if (!elderly) {
            return res.status(404).json({ message: "Elderly not found" });
        }

        if (!elderly.locationFunction) {
            return res.status(403).json({ message: "Elderly has disabled location sharing" });
        }

        res.json({
            latitude: elderly.latitude,
            longitude: elderly.longitude,
            updatedAt: elderly.updatedAt
        });
        } catch (err) {
            res.status(500).json({ message: "Server error", error: err.message });
        }
};


exports.getAllElderly = async (req, res) => {
    try {
        const elderlyList = await Elderly.find()
        .populate("userId", "fullname email");
        console.log("success")

        res.json(elderlyList);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch elderly" });
        console.log("Error",err)
    }
};