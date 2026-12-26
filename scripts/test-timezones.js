// Runs every test once per phone timezone, at the same time: npm run test:timezones
/* eslint-env node */
const { spawn } = require("child_process");

const TIMEZONES = ["Europe/Bucharest", "America/New_York", "Asia/Tokyo"];
const jest = require.resolve("jest/bin/jest");

for (const TZ of TIMEZONES) {
  const child = spawn(process.execPath, [jest, "--ci", "--silent", ...process.argv.slice(2)], { env: { ...process.env, TZ } });
  let output = "";
  child.stdout.on("data", (data) => (output += data));
  child.stderr.on("data", (data) => (output += data));
  child.on("close", (code) => {
    console.log(`\n=== ${TZ}: ${code === 0 ? "passed" : "FAILED"}\n${output}`);
    if (code !== 0) process.exitCode = 1;
  });
}
