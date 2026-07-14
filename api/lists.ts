import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAccessKey } from "./_lib/auth.js";
import { tasksApi } from "./_lib/google.js";
import type { TaskList } from "../src/types";

interface GoogleTaskList {
  id: string;
  title: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireAccessKey(req, res)) return;

  try {
    if (req.method === "GET") {
      const data = await tasksApi<{ items?: GoogleTaskList[] }>(
        "/users/@me/lists"
      );
      const lists: TaskList[] = (data.items ?? []).map((l) => ({
        id: l.id,
        title: l.title,
      }));
      res.status(200).json(lists);
      return;
    }

    if (req.method === "POST") {
      const { title } = req.body as { title: string };
      if (!title?.trim()) {
        res.status(400).json({ error: "title is required" });
        return;
      }
      const created = await tasksApi<GoogleTaskList>("/users/@me/lists", {
        method: "POST",
        body: JSON.stringify({ title: title.trim() }),
      });
      res.status(201).json({ id: created.id, title: created.title });
      return;
    }

    if (req.method === "DELETE") {
      const listId = req.query.listId as string | undefined;
      if (!listId) {
        res.status(400).json({ error: "listId query param is required" });
        return;
      }
      await tasksApi(`/users/@me/lists/${encodeURIComponent(listId)}`, {
        method: "DELETE",
      });
      res.status(204).end();
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    const e = err as Error & { status?: number };
    res.status(e.status ?? 500).json({ error: e.message });
  }
}
