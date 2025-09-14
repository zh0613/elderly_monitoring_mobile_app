const express = require("express");
const router = express.Router();
const {createFall,getFallsByElderly,markFalseAlert} = require("../controllers/fallController");

router.post("/", createFall);
router.get("/elderly/:elderlyId", getFallsByElderly);
router.put("/:fallId/false-alert", markFalseAlert);


module.exports = router;