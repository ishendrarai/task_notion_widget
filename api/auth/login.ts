import type { VercelRequest, VercelResponse } from "@vercel/node";

// Gate this with a query param check too, since it's the route that grants
// long-lived access to your Google account. Visit:
// https://<your-deployment>/api/auth/login?key=<ACCESS_KEY>
export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.query.key !== process.env.ACCESS_KEY) {
    res.status(401).send("Unauthorized");
    return;
  }

  const redirectUri = `https://${req.headers.host}/api/auth/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/tasks",
    access_type: "offline",
    prompt: "consent", // forces Google to hand back a refresh_token every time
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
