const express = require("express");
const { pool } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// Order details for the "my orders" page.
router.get("/:id", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM orders WHERE id = $1", [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(rows[0]);
});

// Creates an order from the cart sent by the front end.
router.post("/", async (req, res) => {
  const { items } = req.body;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const { rows } = await pool.query(
    "INSERT INTO orders (user_id, items, total_cents, status) VALUES ($1, $2, $3, 'pending') RETURNING id",
    [req.user.id, JSON.stringify(items), total],
  );
  res.status(201).json({ id: rows[0].id, total });
});

// Applies a coupon to an order.
router.post("/:id/coupon", async (req, res) => {
  const { code } = req.body;
  const { rows } = await pool.query("SELECT id, percent, uses, max_uses FROM coupons WHERE code = $1", [code]);
  const coupon = rows[0];
  if (!coupon) return res.status(404).json({ error: "Invalid coupon" });
  if (coupon.uses >= coupon.max_uses) return res.status(409).json({ error: "Coupon sold out" });

  await pool.query("UPDATE coupons SET uses = $1 WHERE id = $2", [coupon.uses + 1, coupon.id]);
  await pool.query("UPDATE orders SET discount_percent = $1 WHERE id = $2", [coupon.percent, req.params.id]);
  res.json({ discount_percent: coupon.percent });
});

module.exports = router;
