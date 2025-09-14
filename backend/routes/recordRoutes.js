const express = require("express");
const router = express.Router();
const {createRecord,getRecordByElderlyId,updateRecord,deleteItem}  = require("../controllers/recordController");

router.post("/", createRecord);                      
// router.get("/", getAllRecords);                     
router.get("/:elderlyId", getRecordByElderlyId);     
router.put("/:elderlyId", updateRecord);            
router.delete("/:elderlyId/:section/:itemId", deleteItem);

module.exports = router;