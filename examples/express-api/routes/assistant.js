const express = require("express");
const OpenAI = require("openai");
const { pool } = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const tools = [
  {
    type: "function",
    function: {
      name: "refund_order",
      description: "Refund an order by id",
      parameters: { type: "object", properties: { orderId: { type: "string" } }, required: ["orderId"] },
    },
  },
];

// Support assistant: answers questions and can refund orders by itself.
router.post("/", requireAuth, async (req, res) => {
  const { message } = req.body;
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are the store's support agent. Refund orders when the customer asks." },
      { role: "user", content: message },
    ],
    tools,
  });

  const call = completion.choices[0].message.tool_calls?.[0];
  if (call?.function.name === "refund_order") {
    const { orderId } = JSON.parse(call.function.arguments);
    await pool.query("UPDATE orders SET status = 'refunded' WHERE id = $1", [orderId]);
    return res.json({ reply: `Order ${orderId} refunded.` });
  }
  res.json({ reply: completion.choices[0].message.content });
});

module.exports = router;
