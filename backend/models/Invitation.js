const mongoose = require("mongoose");

const InvitationSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, 
  to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },  
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected"],
    default: "pending"
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Invitation", InvitationSchema);