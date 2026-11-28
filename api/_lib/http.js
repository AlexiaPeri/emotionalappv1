"use strict";

// Shared helpers for the serverless functions in /api.
// Vercel does not expose files in folders starting with "_" as endpoints.

const DEFAULT_ORIGINS = [
  "https://alexiaperineau.com",
  "https://www.alexiaperineau.com",
  "https://emotionalappv1.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

function sendJson(response, status, payload) {
  response.status(status).json(payload);
}

function configuredOrigins(extraOrigins = []) {
  const fromEnvironment = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (process.env.VERCEL_URL) fromEnvironment.push(`https://${process.env.VERCEL_URL}`);
  return new Set([...DEFAULT_ORIGINS, ...extraOrigins, ...fromEnvironment]);
}

// Returns false when a browser origin is not allowed. Requests without an
// Origin header (same-origin navigation, server-to-server) are accepted.
function applyCors(request, response, extraOrigins = []) {
  const origin = request.headers.origin;
  if (!origin) return true;
  if (!configuredOrigins(extraOrigins).has(origin)) return false;
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Vary", "Origin");
  return true;
}

function getClientAddress(request) {
  const forwarded = request.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded) return forwarded.split(",")[0].trim();
  return request.socket?.remoteAddress || "unknown";
}

// Best-effort, per-instance limiter (each serverless instance has its own
// memory). It stops accidental loops; it is not a security boundary.
function createRateLimiter({ maxRequests, windowMs }) {
  const buckets = new Map();
  return function isWithinRateLimit(request) {
    const now = Date.now();
    const address = getClientAddress(request);
    const bucket = buckets.get(address);
    if (!bucket || now - bucket.startedAt >= windowMs) {
      if (buckets.size > 5000) {
        for (const [key, value] of buckets) {
          if (now - value.startedAt >= windowMs) buckets.delete(key);
        }
      }
      buckets.set(address, { startedAt: now, count: 1 });
      return true;
    }
    bucket.count += 1;
    return bucket.count <= maxRequests;
  };
}

function parseJsonBody(request) {
  if (request.body && typeof request.body === "object") return request.body;
  if (typeof request.body !== "string") return {};
  try {
    return JSON.parse(request.body);
  } catch {
    return {};
  }
}

module.exports = { applyCors, createRateLimiter, getClientAddress, parseJsonBody, sendJson };
