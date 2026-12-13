const express = require("express");
const pinoHttp = require("pino-http");
const { logger } = require("./lib/logger");
const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const rateRoutes = require("./routes/rates");

const app = express();
app.use(pinoHttp({ logger }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/rates", rateRoutes);

const port = process.env.PORT || 3000;
app.listen(port, () => logger.info({ port }, "server started"));
