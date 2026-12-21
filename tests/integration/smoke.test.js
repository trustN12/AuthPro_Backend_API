import { test } from "node:test";
import assert from "node:assert/strict";

const BASE_URL =
  process.env.TEST_BASE_URL ||
  "http://localhost:5001/api/v1";

const EMAIL = process.env.TEST_EMAIL;
const PASSWORD = process.env.TEST_PASSWORD;

if (!EMAIL || !PASSWORD) {
  throw new Error("Test credentials are missing.");
}

let accessToken;
let refreshToken;

async function request(
  path,
  { method = "GET", body, token } = {}
) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  return {
    status: response.status,
    data: await response.json(),
  };
}

test("AuthPro API Integration Suite", async (t) => {

  try {

    await t.test("Health check returns HTTP 200", async () => {
      const result = await request("/health");

      assert.equal(result.status, 200);
    });

    await t.test("Login returns a valid JWT pair", async () => {
      const result = await request("/auth/login", {
        method: "POST",
        body: {
          email: EMAIL,
          password: PASSWORD,
        },
      });

      assert.equal(result.status, 200);
      assert.equal(result.data.success, true);

      const tokens = result.data.data.tokens;

      assert.equal(typeof tokens.accessToken, "string");
      assert.equal(typeof tokens.refreshToken, "string");

      assert.ok(tokens.accessToken.length > 0);
      assert.ok(tokens.refreshToken.length > 0);

      accessToken = tokens.accessToken;
      refreshToken = tokens.refreshToken;
    });

    await t.test("Authenticated user profile is accessible", async () => {
      assert.ok(accessToken, "Login must succeed first");

      const result = await request("/auth/me", {
        token: accessToken,
      });

      assert.equal(result.status, 200);
      assert.equal(result.data.success, true);

      assert.equal(
        result.data.user.email,
        EMAIL.trim().toLowerCase()
      );

      assert.equal(
        Object.hasOwn(result.data.user, "password"),
        false
      );
    });

    await t.test("User dashboard is accessible", async () => {
      assert.ok(accessToken, "Login must succeed first");

      const result = await request("/user/dashboard", {
        token: accessToken,
      });

      assert.equal(result.status, 200);
      assert.equal(result.data.success, true);
      assert.equal(result.data.user.role, "user");
    });

    await t.test("Missing JWT returns HTTP 401", async () => {
      const result = await request("/auth/me");

      assert.equal(result.status, 401);
      assert.equal(result.data.success, false);
    });

    await t.test("Invalid JWT returns HTTP 401", async () => {
      const result = await request("/auth/me", {
        token: "invalid.jwt.token",
      });

      assert.equal(result.status, 401);
    });

    await t.test("Regular user cannot access admin dashboard", async () => {
      assert.ok(accessToken, "Login must succeed first");

      const result = await request("/admin/dashboard", {
        token: accessToken,
      });

      assert.equal(result.status, 403);
    });

  } finally {

    // Clean up the session created by this test suite.
    if (refreshToken) {
      await t.test("Test session logout succeeds", async () => {
        const result = await request("/auth/logout", {
          method: "POST",
          body: { refreshToken },
        });

        assert.equal(result.status, 200);
        assert.equal(result.data.success, true);
      });
    }

  }
});