const express = require('express');
const ContactMessage = require('../models/ContactMessage');
const asyncHandler = require('../utils/asyncHandler');
const { text, email } = require('../utils/validation');

const router = express.Router();

router.post('/', asyncHandler(async (req, res) => {
  const message = await ContactMessage.create({
    name: text(req.body.name, 'Name', 2, 80),
    email: email(req.body.email),
    subject: text(req.body.subject, 'Subject', 3, 120),
    message: text(req.body.message, 'Message', 10, 3000)
  });
  return res.status(201).json({ message: 'Thanks for getting in touch. Your message has been received.', id: message._id });
}));

module.exports = router;
