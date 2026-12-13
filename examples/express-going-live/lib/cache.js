const Redis = require("ioredis");

const redis = new Redis(process.env.REDIS_URL);

// Returns the cached value, or runs `load` and keeps the result for `seconds`.
async function remember(key, seconds, load) {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  const value = await load();
  await redis.set(key, JSON.stringify(value), "EX", seconds);
  return value;
}

module.exports = { remember };
