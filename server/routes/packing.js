const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const {
  getPackingList,
  addItem,
  toggleItem,
  deleteItem,
  applyTemplate,
  clearAll,
} = require("../controllers/packingController");

const Trip = require("../models/Trip");
router.use("/:tripId", auth, async (req, res, next) => {
  if (
    !/^[a-f0-9]{24}$/i.test(req.params.tripId) ||
    !(await Trip.exists({ _id: req.params.tripId, user: req.user.id }))
  )
    return res.status(404).json({ msg: "Trip not found" });
  next();
});
router.get("/:tripId", getPackingList);
router.post("/:tripId/items", addItem);
router.patch("/:tripId/items/:itemId", toggleItem);
router.delete("/:tripId/items/:itemId", deleteItem);
router.post("/:tripId/template", applyTemplate);
router.delete("/:tripId/items", clearAll);

module.exports = router;
