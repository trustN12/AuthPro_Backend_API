
import { redis } from "../config/redis.js";
import { cacheKeys } from "../utils/cacheKeys.js";

export const setCache = async (key, value, ttl = 300) => {
  const serializedValue = JSON.stringify(value);

  await redis.set(key, serializedValue, "EX", ttl);

  return true;
};

export const getCache = async (key) => {
  const cachedValue = await redis.get(key);

  if (cachedValue === null) {
    return null;
  }

  return JSON.parse(cachedValue);
};

export const deleteCache = async (key) => {
  return redis.del(key);
};

export const cacheExists = async (key) => {
  return (await redis.exists(key)) === 1;
};

export const getCacheTTL = async (key) => {
  return redis.ttl(key);
};


// export const invalidateUserProfileCache = async (userId) => {
//   const cacheKey = `authpro:user:profile:${userId}`;

//   return redis.del(cacheKey);
// };


export const invalidateUserProfileCache = async (userId) => {
  const cacheKey = cacheKeys.userProfile(userId);

  return redis.del(cacheKey);
};


/*

--- Understand the service ---

Function	               What it does
-------------        -------------------  
setCache()	      Saves JavaScript data as JSON
getCache()	      Retrieves and parses JSON
deleteCache()	    Deletes a cache entry
cacheExists()	    Checks whether a key exists
getCacheTTL()	    Returns remaining lifetime



The default expiration is 300 seconds (5 minutes).

*/