const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Elderly = require("../models/Elderly");
const Caregiver = require("../models/Caregiver");
const { getUserData,updateUser,updateUserLocation ,getElderlyLocation, getAllElderly,updateLocationFunction} = require("../controllers/userController");

router.get("/elderly", getAllElderly);
router.get("/:id", getUserData);
router.put("/:id", updateUser);
router.put("/:id/location", updateUserLocation);
router.get("/:caregiverId/:elderlyId/location", getElderlyLocation);
router.put("/elderly/location-function", updateLocationFunction);


module.exports = router;
