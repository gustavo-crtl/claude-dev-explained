const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { pool } = require("../lib/db");

const router = express.Router();

// Five login attempts per IP every 15 minutes.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });

router.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query("SELECT id, password_hash FROM users WHERE email = $1", [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "1h" });
  res.json({ token });
});

module.exports = router;
