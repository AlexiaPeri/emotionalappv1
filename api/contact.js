"use strict";

const { applyCors, createRateLimiter, parseJsonBody, sendJson } = require("./_lib/http.js");

const CONTACT_DESTINATION = "https://alexiaperineau.com/api/emerge/waitlist";
const isWithinRateLimit = createRateLimiter({ maxRequests: 10, windowMs: 10 * 60 * 1000 });

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function handler(request, response) {
  if (!applyCors(request, response)) {
    return sendJson(response, 403, { error: "Origin not allowed." });
  }
  if (request.method === "OPTIONS") return response.status(204).end();
  if (request.method !== "POST") return sendJson(response, 405, { error: "Method not allowed." });
  if (!isWithinRateLimit(request)) return sendJson(response, 429, { error: "Too many messages. Try again later." });

  const body = parseJsonBody(request);
  const website = typeof body.website === "string" ? body.website.trim() : "";
  if (website) return sendJson(response, 200, { ok: true });

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const consent = body.consent === true;

  if (!name || name.length > 120) return sendJson(response, 400, { error: "Please enter your name." });
  if (!isValidEmail(email) || email.length > 254) return sendJson(response, 400, { error: "Please enter a valid email." });
  if (!message || message.length > 2000) return sendJson(response, 400, { error: "Please enter a message." });
  if (!consent) return sendJson(response, 400, { error: "Consent is required." });

  try {
    const upstream = await fetch(CONTACT_DESTINATION, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        message: `Message from the Emerge app\nName: ${name}\n\n${message}`,
        consent: true,
        website: "",
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!upstream.ok) throw new Error(`Contact destination returned ${upstream.status}.`);
    return sendJson(response, 200, { ok: true });
  } catch (error) {
    console.error("Contact forwarding failed", { message: error.message });
    return sendJson(response, 502, { error: "The message could not be sent. Please try again." });
  }
}

module.exports = handler;
module.exports.CONTACT_DESTINATION = CONTACT_DESTINATION;
