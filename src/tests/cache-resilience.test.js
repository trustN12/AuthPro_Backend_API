
import assert from "node:assert/strict";
import { redis, waitForCacheReady } from "../config/redis.js";
import { getCache, cacheExists } from "../services/cache.service.js";

const testCacheResilience = async () => {
  const cacheKey = "authpro:test:corrupted-cache";

  try {

     // 0. Connect Redis and wait for cache recovery
    await redis.ping();
    await waitForCacheReady();

    // 1. Store invalid JSON directly in Redis
    await redis.set(
      cacheKey,
      '{"name": "AuthPro"',
      "EX",
      120
    );

    console.log("STEP 1: Corrupted JSON stored.");

    // 2. Try to retrieve corrupted data
    const cachedData = await getCache(cacheKey);

    console.log("STEP 2: Cache result:", cachedData);

    // 3. Check whether corrupted data was deleted
    const exists = await cacheExists(cacheKey);

    console.log("STEP 3: Cache exists:", exists);

    // 4. Verify expected results
    assert.equal(cachedData, null);
    assert.equal(exists, false);

    console.log("TEST PASSED: Corrupted cache recovered successfully.");
  } catch (error) {
    console.error("TEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    await redis.quit();
  }
};

testCacheResilience();
