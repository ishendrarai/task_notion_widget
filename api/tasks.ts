import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAccessKey } from "./_lib/auth.js";
import { tasksApi } from "./_lib/google.js";
import type { Task } from "../src/types";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireAccessKey(req, res)) return;

  const listId = req.query.listId as string | undefined;
  if (!listId) {
    res.status(400).json({ error: "listId query param is required" });
    return;
  }

  try {
    if (req.method === "GET") {
      const data = await tasksApi<{ items?: Task[] }>(
        `/lists/${encodeURIComponent(listId)}/tasks?showCompleted=true&showHidden=true&maxResults=100`
      );
      // Keep Google's natural position order — the frontend needs this to
      // compute correct "previous" ids for move-up/move-down.
      res.status(200).json(data.items ?? []);
      return;
    }

    if (req.method === "POST") {
      const { title, notes } = req.body as { title: string; notes?: string };
      const parent = req.query.parent as string | undefined;
      
      if (!title?.trim()) {
        res.status(400).json({ error: "title is required" });
        return;
      }
      
      const params = new URLSearchParams();
      if (parent) params.set("parent", parent);
      const queryStr = params.toString() ? `?${params.toString()}` : "";
      
      const created = await tasksApi<Task>(
        `/lists/${encodeURIComponent(listId)}/tasks${queryStr}`,
        {
          method: "POST",
          body: JSON.stringify({ title: title.trim(), notes }),
        }
      );
      res.status(201).json(created);
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    const e = err as Error & { status?: number };
    res.status(e.status ?? 500).json({ error: e.message });
  }
}
