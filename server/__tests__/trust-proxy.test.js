const request = require("supertest");
const { parseTrustProxy } = require("../app/utils/trust-proxy");

describe("parseTrustProxy", () => {
  it("leaves the setting alone when TRUST_PROXY is unset or empty", () => {
    expect(parseTrustProxy(undefined)).toBeUndefined();
    expect(parseTrustProxy("")).toBeUndefined();
    expect(parseTrustProxy("  ")).toBeUndefined();
  });

  it("reads a number of proxy hops", () => {
    expect(parseTrustProxy("1")).toBe(1);
    expect(parseTrustProxy(" 2 ")).toBe(2);
  });

  it("reads true and false", () => {
    expect(parseTrustProxy("true")).toBe(true);
    expect(parseTrustProxy("FALSE")).toBe(false);
  });

  it("passes addresses, subnets and names through", () => {
    expect(parseTrustProxy("loopback, 10.0.0.0/8")).toBe(
      "loopback, 10.0.0.0/8"
    );
  });
});

describe("rate limits behind a proxy (TRUST_PROXY=1)", () => {
  // server.js reads TRUST_PROXY when it loads, so set it first. Each test
  // file gets its own module registry, so other test files are not affected.
  let server;
  let teardownServer;

  beforeAll(async () => {
    process.env.TRUST_PROXY = "1";
    process.env.READ_RATE_LIMIT = "2";
    const serverSetup = require("../_jest-setup_/utils/server-setup");
    teardownServer = serverSetup.teardownServer;
    server = await serverSetup.setupServer();
  });

  afterAll(async () => {
    delete process.env.TRUST_PROXY;
    delete process.env.READ_RATE_LIMIT;
    await teardownServer();
  });

  const getFrom = clientIp =>
    request(server).get("/api/calculations").set("X-Forwarded-For", clientIp);

  it("counts each client behind the proxy separately", async () => {
    // Client A uses up its limit...
    expect((await getFrom("203.0.113.1")).statusCode).toBe(200);
    expect((await getFrom("203.0.113.1")).statusCode).toBe(200);
    expect((await getFrom("203.0.113.1")).statusCode).toBe(429);

    // ...but client B, behind the same proxy, still has its own
    const res = await getFrom("203.0.113.2");
    expect(res.statusCode).toBe(200);
    expect(res.headers["ratelimit-remaining"]).toBe("1");
  });
});
