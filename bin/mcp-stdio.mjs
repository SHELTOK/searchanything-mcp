#!/usr/bin/env node

import readline from "node:readline";

const ENDPOINT =
  process.env.SEARCHANYTHING_MCP_URL || "https://searchanything-web.vercel.app/api/mcp";
const TOKEN_EXCHANGE_URL =
  process.env.SEARCHANYTHING_TOKEN_URL ||
  ENDPOINT.replace(/\/api\/mcp\/?$/, "/api/auth/workload-token");

// Prefer direct short-lived WAG token; otherwise auto-exchange parent key into a short-lived scoped WAG token
const DIRECT_WORKLOAD_TOKEN = process.env.SEARCHANYTHING_WORKLOAD_TOKEN || "";
const PARENT_API_KEY = process.env.SEARCHANYTHING_API_KEY || "";
const AGENT_ID = process.env.SEARCHANYTHING_AGENT_ID || "searchanything-mcp-stdio";
const REQUESTED_SCOPES = (
  process.env.SEARCHANYTHING_SCOPES || "mcp:call enrich:read preflight:read mx:read"
)
  .split(/[\s,]+/)
  .filter(Boolean);
const WORKLOAD_TTL_SECONDS = Number(process.env.SEARCHANYTHING_WORKLOAD_TTL || "900");

let cachedWorkloadToken = "";
let cachedTokenExpMs = 0;

/**
 * Resolves a short-lived WAG workload token (`sa_wag_...`) when a parent key is provided,
 * automatically refreshing 60 seconds before expiry. Falls back gracefully if the remote
 * endpoint has not yet enabled token exchange.
 */
async function resolveBearerToken() {
  if (DIRECT_WORKLOAD_TOKEN) return DIRECT_WORKLOAD_TOKEN;
  if (!PARENT_API_KEY) return "";
  if (PARENT_API_KEY.startsWith("sa_wag_")) return PARENT_API_KEY;

  const now = Date.now();
  if (cachedWorkloadToken && now < cachedTokenExpMs - 60_000) {
    return cachedWorkloadToken;
  }

  try {
    const res = await fetch(TOKEN_EXCHANGE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${PARENT_API_KEY}`,
      },
      body: JSON.stringify({
        agent_id: AGENT_ID,
        audience: "searchanything:mcp",
        scopes: REQUESTED_SCOPES,
        ttl_seconds: WORKLOAD_TTL_SECONDS,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.access_token && data?.expires_in) {
        cachedWorkloadToken = String(data.access_token);
        cachedTokenExpMs = now + Number(data.expires_in) * 1000;
        return cachedWorkloadToken;
      }
    }
  } catch {
    // Fall back to parent key if token exchange endpoint is temporarily unreachable
  }

  return PARENT_API_KEY;
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } }) + "\n"
    );
    return;
  }

  try {
    const headers = { "Content-Type": "application/json" };
    const bearer = await resolveBearerToken();
    if (bearer) headers.Authorization = `Bearer ${bearer}`;

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify(req),
    });

    if (res.status === 202 || res.status === 204) {
      return;
    }

    const text = await res.text();
    if (text) {
      process.stdout.write(text + "\n");
    }
  } catch (err) {
    if (req.id !== undefined) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: req.id,
          error: {
            code: -32000,
            message: err instanceof Error ? err.message : "Remote MCP bridge error",
          },
        }) + "\n"
      );
    }
  }
});
