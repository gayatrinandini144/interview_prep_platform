const rateLimit = require('express-rate-limit');

// Generic limiter for the whole API (per IP)
const general = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 400,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down and try again shortly.' }
});

// Stricter limiter for routes that can call the AI (per logged-in user).
// Always mount it AFTER requireAuth so req.userId exists.
const aiLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.userId || 'anonymous'),
  message: { message: 'You are going very fast. Please wait a few minutes and continue.' }
});

module.exports = { general, aiLimit };
