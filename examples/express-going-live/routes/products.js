const express = require("express");
const { pool } = require("../lib/db");
const { remember } = require("../lib/cache");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Public catalog: kept in Redis for 60 seconds and in the browser for 30.
router.get("/", async (req, res) => {
  const products = await remember("products:all", 60, async () => {
    const { rows } = await pool.query("SELECT id, name, price_cents FROM products ORDER BY name");
    return rows;
  });
  res.set("Cache-Control", "public, max-age=30");
  res.json(products);
});

// Only signed-in staff can add products.
router.post("/", requireAuth, async (req, res) => {
  const { name, price_cents } = req.body;
  const { rows } = await pool.query(
    "INSERT INTO products (name, price_cents) VALUES ($1, $2) RETURNING id",
    [name, price_cents],
  );
  res.status(201).json({ id: rows[0].id });
});

router.delete("/:id", requireAuth, async (req, res) => {
  await pool.query("DELETE FROM products WHERE id = $1", [req.params.id]);
  res.status(204).end();
});

module.exports = router;
