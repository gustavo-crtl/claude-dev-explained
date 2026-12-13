const express = require("express");
const authRoutes = require("./routes/auth");
const orderRoutes = require("./routes/orders");
const adminRoutes = require("./routes/admin");
const webhookRoutes = require("./routes/webhooks");
const assistantRoutes = require("./routes/assistant");
const reviewRoutes = require("./routes/reviews");

const app = express();
app.use(express.json());
app.use(express.static("public"));

app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/reviews", reviewRoutes);

app.listen(process.env.PORT || 3000);
