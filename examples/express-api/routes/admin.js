const express = require("express");
const { pool } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// Back-office: every customer with contact data.
router.get("/users", async (req, res) => {
  const { rows } = await pool.query("SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC");
  res.json(rows);
});

// Back-office: refund an order.
router.post("/orders/:id/refund", async (req, res) => {
  await pool.query("UPDATE orders SET status = 'refunded' WHERE id = $1", [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
