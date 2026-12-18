const router = require("express").Router();
const { searchPlaces } = require("../controllers/bookingController");
const auth = require("../middleware/auth");

router.post("/places/search", auth, searchPlaces);

// Retired clients must never mistake a response for a reservation.
router.post(
  ["/flights/book", "/hotels/book", "/flights/search", "/hotels/search"],
  (req, res) => {
    res.status(410).json({
      msg: "Choose a provider in the itinerary to search and book on its website. No reservation was made.",
    });
  },
);

module.exports = router;
