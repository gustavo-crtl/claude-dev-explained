const express = require("express");
const { remember } = require("../lib/cache");

const router = express.Router();

// Exchange rates from a public API, so prices can be shown in other currencies.
router.get("/", async (req, res) => {
  const rates = await remember("rates:brl", 3600, async () => {
    const response = await fetch("https://api.frankfurter.app/latest?from=BRL");
    return response.json();
  });
  res.json(rates);
});

module.exports = router;
