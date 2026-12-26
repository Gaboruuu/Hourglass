/**
 * Lets browsers and the app reuse a public read for a minute instead of asking again.
 * Call it only when the answer is a success: errors must not be cached.
 */
const allowCaching = (res) => res.set("Cache-Control", "public, max-age=60");

module.exports = { allowCaching };
