import "server-only";
import { Redis } from "@upstash/redis";

let cached: Redis | null = null;

export function getRedisClient(): Redis {
  if (!cached) {
    const url = process.env.KV_REST_API_URL;
    const token = process.env.KV_REST_API_TOKEN;

    if (!url || !token) {
      throw new Error("KV_REST_API_URL and KV_REST_API_TOKEN must be set");
    }

    cached = new Redis({ url, token });
  }
  return cached;
}
