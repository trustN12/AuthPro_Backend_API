
import assert from "node:assert/strict";

import { redis, waitForCacheReady } from "../config/redis.js";

import {
  getCache,
  setCache,
  invalidateUserProfileCache,
} from "../services/cache.service.js";

const testCacheFailure = async () => {
  const cacheKey = "authpro:test:connection-failure";

  try {
    // 1. Verify Redis is working
    const response = await redis.ping();
await waitForCacheReady();

    assert.equal(response, "PONG");

    console.log("STEP 1: Redis is connected.");

    // 2. Simulate connection failure
    redis.disconnect();

    console.log("STEP 2: Redis disconnected.");

    // 3. Test cache read failure
    const cachedData = await getCache(cacheKey);

    assert.equal(cachedData, null);

    console.log("STEP 3: Cache read returned:", cachedData);

    // 4. Test cache write failure
    const stored = await setCache(
      cacheKey,
      { name: "AuthPro" },
      120
    );

    assert.equal(stored, false);

    console.log("STEP 4: Cache write returned:", stored);

    // 5. Test cache invalidation failure
    const invalidated = await invalidateUserProfileCache(
      "test-user-123"
    );

    assert.equal(invalidated, false);

    console.log(
      "STEP 5: Cache invalidation returned:",
      invalidated
    );

    console.log("TEST PASSED: Cache failures handled safely.");
  } catch (error) {
    console.error("TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    redis.disconnect();
  }
};

testCacheFailure();
