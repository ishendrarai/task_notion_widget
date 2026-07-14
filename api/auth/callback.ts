import type { VercelRequest, VercelResponse } from "@vercel/node";
import { saveRefreshToken } from "../_lib/google.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const code = req.query.code as string | undefined;
  if (!code) {
    res.status(400).send("Missing ?code from Google");
    return;
  }

  const redirectUri = `https://${req.headers.host}/api/auth/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      code,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    const body = await tokenRes.text();
    res.status(500).send(`Token exchange failed: ${body}`);
    return;
  }

  const data = (await tokenRes.json()) as {
    refresh_token?: string;
    access_token: string;
  };

  if (!data.refresh_token) {
    res
      .status(500)
      .send(
        "Google didn't return a refresh_token. Revoke this app's access at https://myaccount.google.com/permissions and try /api/auth/login again — Google only issues a refresh_token on the first consent."
      );
    return;
  }

  await saveRefreshToken(data.refresh_token);

  res
    .status(200)
    .send(
      "Google Tasks connected. You can close this tab and open the widget."
    );
}
