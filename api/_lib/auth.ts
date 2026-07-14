import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * Returns true if the request is authorized. Sends a 401 and returns false otherwise.
 * This is a single-user widget, so we gate access with one shared secret
 * (set as ACCESS_KEY in your Vercel project's environment variables)
 * rather than full session/user management.
 */
export function requireAccessKey(
  req: VercelRequest,
  res: VercelResponse
): boolean {
  const provided = req.headers["x-access-key"];
  const expected = process.env.ACCESS_KEY;

  if (!expected) {
    res.status(500).json({ error: "ACCESS_KEY is not configured on the server" });
    return false;
  }
  if (provided !== expected) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  return true;
}
