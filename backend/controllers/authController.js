
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
dotenv.config(); 

//TODO:
//+unlinkCaregiver()

const Caregiver = require("../models/Caregiver");
const Elderly = require("../models/Elderly");
const Invitation = require("../models/Invitation.js");

exports.registerUser = async (req, res) => {
    const {
        fullname,
        dateOfBirth,
        gender,
        email,
        phone,
        password,
        role,
        assignedElderly,
        caregiverId,
        medicalConditions,
        emergencyContact
    } = req.body;

    try {
        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({
        fullname,
        dateOfBirth,
        gender,
        email,
        phone,
        passwordHash,
        role
        });

        if (role === "caregiver") {
        await Caregiver.create({
            userId: user._id,
            assignedElderly: assignedElderly || []
        });
        } else if (role === "elderly") {
        await Elderly.create({
            userId: user._id,
            caregiverId: caregiverId || null,
            medicalConditions: medicalConditions || [],
            emergencyContact: emergencyContact || ""
        });
        }

        res.status(201).json({ message: "User registered", userId: user._id, role });
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: "Registration failed", details: err.message });
    }
};

exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ error: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

        let profile = null;
        if (user.role === "caregiver") {
            profile = await Caregiver.findOne({ userId: user._id }).populate("assignedElderly");
        } else if (user.role === "elderly") {
            profile = await Elderly.findOne({ userId: user._id }).populate("caregiverId");
        }

        console.log(" response user object:", {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        });

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' } 
        );

        res.json({
            message: "Login successful",
            user: {
                _id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            },
            token

        });
    } catch (err) {
        res.status(500).json({ error: "Login failed" });
    }
};

exports.fetchUserFromToken = async (req, res) => {
    const token = req.headers.authorization?.split(" ")[1]; 

    if (!token) return res.status(401).json({ error: "No token provided" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select("-password");

        if (!user) return res.status(404).json({ error: "User not found" });
        
        res.json({ user });
    } catch (err) {
        res.status(401).json("Invalid token: " + err.message);
    }
};

exports.searchElderly = async (req, res) => {
    try {
        const { email, code } = req.query;

        let query = { role: "elderly" };
        if (email) query.email = email;
        if (code) query.inviteCode = code;

        const elderly = await User.findOne(query);
        if (!elderly) return res.status(404).json({ error: "Elderly not found" });

        res.json({ id: elderly._id, username: elderly.username, email: elderly.email, inviteCode: elderly.inviteCode });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
};


exports.sendInvitation = async (req, res) => {
    try {
        const { caregiverId, elderlyId } = req.body;

        const caregiver = await User.findById(caregiverId);
        const elderly = await User.findById(elderlyId);

        if (!caregiver || !elderly) {
        return res.status(404).json({ error: "User not found" });
        }
        if (caregiver.role !== "caregiver") {
        return res.status(400).json({ error: "Only caregivers can send invitations" });
        }

        
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const recentPending = await Invitation.findOne({
        from: caregiverId,
        to: elderlyId,
        status: "pending",
        createdAt: { $gte: fiveMinutesAgo }
        });

        if (recentPending) {
            console.log("Recent pending invitation:", recentPending);
            return res
                .status(400)
                .json({ error: "You already sent an invitation within the last 5 minutes." });
        }


        const alreadyAccepted = await Invitation.findOne({
            from: caregiverId,
            to: elderlyId,
            status: "accepted"
        });

        if (alreadyAccepted) {
            console.log("Invitation already accepted:", alreadyAccepted);
            return res
                .status(400)
                .json({ error: "Invitation already accepted. Cannot invite again." });
        }

    
        const invite = await Invitation.create({
            from: caregiverId,
            to: elderlyId
        });

        res.json(invite);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
};

exports.getPendingInvites = async (req, res) => {
    try {
        const { elderlyId } = req.params;
        const invites = await Invitation.find({ to: elderlyId, status: "pending" })
        .populate("from", "fullName email");
        res.json(invites);
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
};

exports.acceptInvitation = async (req, res) => {
    try {
        const { inviteId } = req.params;
        const { action } = req.body; // "accept" or "reject"

        const invite = await Invitation.findById(inviteId);
        if (!invite) return res.status(404).json({ error: "Invite not found" });

        invite.status = action === "accept" ? "accepted" : "rejected";
        await invite.save();

        
        if (action === "accept") {
            const elderly = await Elderly.findOneAndUpdate(
                { userId: invite.to },
                { caregiverId: invite.from },
                { new: true }
            );

            const caregiver = await Caregiver.findOneAndUpdate(
                { userId: invite.from },
                { $addToSet: { assignedElderly: elderly._id } },
                { new: true }
            );

            return res.json({
                message: "Invitation accepted",
                invite,
                elderly,
                caregiver
            });
        }

        res.json({ message: "Invitation rejected", invite });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
};