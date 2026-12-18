const express = require("express");
const rateLimit = require("express-rate-limit");
const { body, validationResult } = require("express-validator");
const sendEmail = require("../utils/sendEmail");

const router = express.Router();
router.post(
  "/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: { message: "Too many messages. Please try again in 15 minutes." },
  }),
  body("name").isString().trim().isLength({ min: 1, max: 100 }),
  body("email").isString().trim().isEmail().isLength({ max: 254 }),
  body("subject").optional().isString().trim().isLength({ max: 150 }),
  body("message").isString().trim().isLength({ min: 1, max: 4000 }),
  async (req, res) => {
    if (!validationResult(req).isEmpty()) {
      return res
        .status(400)
        .json({ message: "Check your name, email and message." });
    }
    const user = process.env.EMAIL_USER || process.env.SMTP_USER;
    const inbox = process.env.CONTACT_EMAIL || user;
    if (
      !user ||
      !(process.env.EMAIL_PASS || process.env.SMTP_PASS) ||
      !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(inbox)
    ) {
      return res.status(503).json({
        message: "Messaging is currently unavailable. Please try again later.",
      });
    }
    const { name, email, subject, message } = req.body;
    try {
      const result = await sendEmail({
        email: inbox,
        replyTo: email,
        subject: "PackGo support request",
        message: [name, email, subject, "", message].join("\n"),
      });
      if (!result.accepted?.length) throw new Error("Message not accepted");
      res.json({ sent: true });
    } catch {
      res
        .status(502)
        .json({ message: "Your message could not be sent. Please try again." });
    }
  },
);
module.exports = router;
