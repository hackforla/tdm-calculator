const request = require("supertest");
const {
  setupServer,
  teardownServer
} = require("../_jest-setup_/utils/server-setup");

let server;

beforeAll(async () => {
  server = await setupServer();
});

afterAll(async () => {
  delete process.env.READ_RATE_LIMIT;
  await teardownServer();
});

describe("rate limiting of GET requests to the web API", () => {
  // The limit is read on each request, so a small one keeps the test fast.
  // Each test file gets its own module registry, so this limiter's counts
  // don't carry over to other test files.
  const limit = 3;

  beforeAll(() => {
    process.env.READ_RATE_LIMIT = String(limit);
  });

  it("sends the rate limit headers on GET requests", async () => {
    const res = await request(server).get("/api/calculations");
    expect(res.statusCode).toBe(200);
    expect(res.headers["ratelimit-limit"]).toBe(String(limit));
    expect(res.headers["ratelimit-remaining"]).toBe(String(limit - 1));
  });

  it("counts GET requests to all endpoints together", async () => {
    // One request was made in the test above
    const res = await request(server).get("/api/faqcategories");
    expect(res.statusCode).toBe(200);
    expect(res.headers["ratelimit-remaining"]).toBe(String(limit - 2));
  });

  it("does not count other methods", async () => {
    const res = await request(server)
      .post("/api/accounts/login")
      .send({ email: "nobody@test.com", password: "wrong" });
    expect(res.statusCode).not.toBe(429);
    // The read limiter adds no headers to requests it skips: these come from
    // loginLimiter, which has its own limit
    expect(res.headers["ratelimit-limit"]).not.toBe(String(limit));
  });

  it("returns 429 once the limit is used up", async () => {
    // The third GET uses up the limit...
    let res = await request(server).get("/api/calculations");
    expect(res.statusCode).toBe(200);
    expect(res.headers["ratelimit-remaining"]).toBe("0");

    // ...so the next one, to any endpoint, is refused
    res = await request(server).get("/api/about");
    expect(res.statusCode).toBe(429);
    expect(res.headers["retry-after"]).toBeDefined();
  });
});

describe("rate limiting of write requests to the web API", () => {
  const remaining = res => Number(res.headers["ratelimit-remaining"]);

  it("counts each POST, PUT and DELETE once, toward the same write limit", async () => {
    // Earlier tests in this file already made write requests, so compare
    // each count with the one before. None of these routes list
    // writeLimiter: the limit comes from writeMethodsLimiter on the /api
    // router, as it will for new routes.
    const post = await request(server).post("/api/feedbacks").send({});
    expect(post.headers["ratelimit-limit"]).toBe("100");

    const put = await request(server).put("/api/dro/1").send({});
    expect(put.headers["ratelimit-limit"]).toBe("100");
    expect(remaining(put)).toBe(remaining(post) - 1);

    const del = await request(server).delete("/api/projects/1");
    expect(del.headers["ratelimit-limit"]).toBe("100");
    expect(remaining(del)).toBe(remaining(put) - 1);
  });

  it("does not limit the exempt endpoint", async () => {
    // PUT /api/projects/updateCalculationId/:id, in any letter case and with
    // or without a trailing slash, as Express routes it
    for (const path of [
      "/api/projects/updateCalculationId/1",
      "/api/projects/UPDATECALCULATIONID/1",
      "/api/projects/updateCalculationId/1/"
    ]) {
      const res = await request(server).put(path).send({});
      expect(res.headers["ratelimit-limit"]).toBeUndefined();
    }
  });

  it("limits other PUT requests to the projects routes", async () => {
    const res = await request(server).put("/api/projects/updateDroId/1");
    expect(res.headers["ratelimit-limit"]).toBe("100");
  });
});
