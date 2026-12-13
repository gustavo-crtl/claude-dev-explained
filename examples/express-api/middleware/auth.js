const jwt = require("jsonwebtoken");

// Reads the bearer token and puts the user on req.user.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "");
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Not signed in" });
  }
}

module.exports = { requireAuth };
