const router = require("express").Router();
const auth = require("../middleware/auth");
const User = require("../models/User");
const Destination = require("../models/Destination");

router.use(auth);
router.get("/", async (req, res) => {
  const user = await User.findById(req.user.id).select("savedPlaces");
  if (!user) return res.status(401).json({ msg: "Sign in again." });
  res.json({ ids: user.savedPlaces });
});

router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const saved = req.body?.saved;
  if (!/^[a-f0-9]{24}$/i.test(id) || typeof saved !== "boolean")
    return res.status(400).json({ msg: "Invalid place or save action." });
  if (saved && !(await Destination.exists({ _id: id })))
    return res.status(404).json({ msg: "This place is no longer available." });
  const update = saved
    ? { $addToSet: { savedPlaces: id } }
    : { $pull: { savedPlaces: id } };
  const user = await User.findByIdAndUpdate(req.user.id, update, {
    new: true,
  }).select("savedPlaces");
  if (!user) return res.status(401).json({ msg: "Sign in again." });
  res.json({ ids: user.savedPlaces });
});
module.exports = router;
