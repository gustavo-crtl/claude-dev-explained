const express = require("express");
const { pool } = require("../db");

const router = express.Router();

// Mercado Pago notifies here when a Pix or card payment changes status.
router.post("/mercadopago", async (req, res) => {
  const { external_reference: orderId, status } = req.body.data || {};
  if (status === "approved") {
    await pool.query("UPDATE orders SET status = 'paid' WHERE id = $1", [orderId]);
  }
  res.sendStatus(200);
});

module.exports = router;
