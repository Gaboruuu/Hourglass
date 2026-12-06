const fs = require("fs");
const os = require("os");
const path = require("path");

// No real pool and no local .env: every test passes its own env.
jest.mock("mysql2", () => ({ createPool: jest.fn(() => ({ promise: () => ({ query: jest.fn() }) })) }));
jest.mock("dotenv", () => ({ config: jest.fn() }));

const { getSslConfig } = require("../src/config/db.config");

describe("getSslConfig", () => {
  let tmpDir;
  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "db-config-test-"));
  });
  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test("no TLS unless DB_SSL=REQUIRED", () => {
    expect(getSslConfig({})).toBe(false);
    expect(getSslConfig({ DB_SSL: "DISABLED" })).toBe(false);
    expect(getSslConfig({ DB_SSL: "required" })).toBe(false);
  });

  test("REQUIRED without DB_CA_PATH verifies against Node's public CAs", () => {
    const ssl = getSslConfig({ DB_SSL: "REQUIRED" });
    expect(ssl).toEqual({ rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2" });
    expect(ssl).not.toHaveProperty("ca");
  });

  test("an empty DB_CA_PATH counts as not set", () => {
    expect(getSslConfig({ DB_SSL: "REQUIRED", DB_CA_PATH: "" })).not.toHaveProperty("ca");
  });

  test("REQUIRED with DB_CA_PATH verifies against that CA file", () => {
    const caPath = path.join(tmpDir, "ca.pem");
    fs.writeFileSync(caPath, "-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----\n");
    expect(getSslConfig({ DB_SSL: "REQUIRED", DB_CA_PATH: caPath })).toEqual({
      rejectUnauthorized: true,
      verifyIdentity: true,
      minVersion: "TLSv1.2",
      ca: "-----BEGIN CERTIFICATE-----\ntest\n-----END CERTIFICATE-----\n",
    });
  });

  test("an unreadable DB_CA_PATH stops startup with a clear error", () => {
    const missing = path.join(tmpDir, "missing.pem");
    expect(() => getSslConfig({ DB_SSL: "REQUIRED", DB_CA_PATH: missing })).toThrow(
      /DB_CA_PATH: can't read the CA certificate at ".*missing\.pem" \(ENOENT\)/
    );
  });

  test("certificate and host name checks are never turned off", () => {
    const caPath = path.join(tmpDir, "ca2.pem");
    fs.writeFileSync(caPath, "x");
    for (const env of [{ DB_SSL: "REQUIRED" }, { DB_SSL: "REQUIRED", DB_CA_PATH: caPath }]) {
      expect(getSslConfig(env)).toMatchObject({ rejectUnauthorized: true, verifyIdentity: true });
    }
  });
});

test("the pool is created with the SSL config from the environment", () => {
  const saved = { DB_SSL: process.env.DB_SSL, DB_CA_PATH: process.env.DB_CA_PATH };
  process.env.DB_SSL = "REQUIRED";
  delete process.env.DB_CA_PATH;
  try {
    jest.isolateModules(() => {
      const mysql = require("mysql2");
      mysql.createPool.mockClear();
      require("../src/config/db.config");
      expect(mysql.createPool).toHaveBeenCalledWith(
        expect.objectContaining({ ssl: { rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2" } })
      );
    });
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
