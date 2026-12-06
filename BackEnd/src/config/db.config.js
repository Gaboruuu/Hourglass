const fs = require('fs');
const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

/**
 * TLS for the database (TiDB Cloud). With DB_SSL=REQUIRED the server certificate is always verified:
 * - DB_CA_PATH set: against that CA file (TiDB's CA from the Connect dialog; on Render a Secret File,
 *   e.g. DB_CA_PATH=/etc/secrets/tidb-ca.pem). An unreadable file stops the server at startup.
 * - DB_CA_PATH empty: against Node's built-in public CAs, which already trust TiDB Cloud's
 *   Let's Encrypt certificate.
 * Any other DB_SSL value connects without TLS (only for a local MySQL).
 * verifyIdentity: mysql2 only checks that the certificate is for DB_HOST when this is set; without it
 * any valid certificate for any domain would be accepted.
 */
function getSslConfig(env = process.env) {
  if (env.DB_SSL !== 'REQUIRED') return false;

  const ssl = { rejectUnauthorized: true, verifyIdentity: true, minVersion: 'TLSv1.2' };
  const caPath = env.DB_CA_PATH;
  if (!caPath) return ssl;

  try {
    return { ...ssl, ca: fs.readFileSync(caPath, 'utf8') };
  } catch (error) {
    throw new Error(`DB_CA_PATH: can't read the CA certificate at "${caPath}" (${error.code || error.message})`);
  }
}

// Create a connection pool to the MySQL database
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // DATE columns come back as "YYYY-MM-DD" strings. As Date objects they'd be local midnight of the
  // server's timezone, and toISOString() would shift them a day on any server that isn't UTC.
  // Only DATE: timestamps (users.updated_at, created_at) stay Date objects.
  dateStrings: ['DATE'],
  ssl: getSslConfig()
});

// Use promise wrapper for async/await support
const promisePool = pool.promise();

// Test the database connection
const testConnection = async () => {
  try {
    await promisePool.query('SELECT 1');
    console.log('MySQL database connection established successfully');
    return true;
  } catch (error) {
    console.error('Error connecting to MySQL database:', error);
    return false;
  }
};

module.exports = {
  pool: promisePool,
  testConnection,
  getSslConfig
};
