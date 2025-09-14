const express = require("express");
const router = express.Router();
const {showReminders, addReminder, updateReminder, deleteReminder,markComplete}  = require("../controllers/reminderController");

router.get("/:elderlyId", showReminders);
router.post("/", addReminder);
router.put("/:id", updateReminder);
router.delete("/:id", deleteReminder);
router.put("/:reminderId/complete", markComplete);

module.exports = router;