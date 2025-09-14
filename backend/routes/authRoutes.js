const express = require("express");
const router = express.Router();
const { registerUser, loginUser,fetchUserFromToken,searchElderly,getPendingInvites, 
    sendInvitation,acceptInvitation } = require("../controllers/authController");

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", fetchUserFromToken);
router.get("/search-elderly", searchElderly);
router.get("/pending-invites/:elderlyId", getPendingInvites);
router.post("/send", sendInvitation);
router.post("/accept/:inviteId", acceptInvitation);

module.exports = router;
