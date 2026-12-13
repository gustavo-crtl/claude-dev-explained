const express = require("express");
const { pool } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/:productId", async (req, res) => {
  const { rows } = await pool.query("SELECT author, text FROM reviews WHERE product_id = $1", [req.params.productId]);
  res.json(rows);
});

router.post("/:productId", requireAuth, async (req, res) => {
  const { text } = req.body;
  await pool.query("INSERT INTO reviews (product_id, author, text) VALUES ($1, $2, $3)", [req.params.productId, req.user.id, text]);
  res.status(201).json({ ok: true });
});

module.exports = router;
