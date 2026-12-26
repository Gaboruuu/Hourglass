const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

const { getJwtSecret, getJwtExpiration, isAuthEnforced } = require("./config/auth.config");

// Refuse to start with a missing or weak JWT secret, or an unusable token lifetime
// (both throw with a clear message), instead of failing on every login later
getJwtSecret();
getJwtExpiration();

// Throws if DB_CA_PATH is set but the CA certificate can't be read
const db = require("./config/db.config");
const { createApp } = require("./app");
const publicLists = require("./services/publicLists");

const app = createApp();

// Set port and start server
const PORT = process.env.PORT || 8080;
app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}.`);
  if (!isAuthEnforced()) {
    console.warn("AUTH_ENFORCE=false: authorization is in report-only mode (rejections are only logged)");
  }
  if (!process.env.SYNC_API_KEYS) {
    console.warn("SYNC_API_KEYS is empty: EventsSync can't write until a key is set");
  }

  // Test database connection
  const connected = await db.testConnection();
  if (!connected) return;
  console.log("Database connection verified.");
  try {
    await publicLists.warmUp();
  } catch (error) {
    console.error(`[cache] loading the lists at startup failed, the first request will retry: ${error.message}`);
  }
});
