import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAccessKey } from "./_lib/auth.js";
import { tasksApi } from "./_lib/google.js";
import type { Task } from "../src/types";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireAccessKey(req, res)) return;

  const listId = req.query.listId as string | undefined;
  const taskId = req.query.taskId as string | undefined;
  if (!listId || !taskId) {
    res.status(400).json({ error: "listId and taskId query params are required" });
    return;
  }

  try {
    if (req.method === "PATCH") {
      const patch = req.body as Partial<Pick<Task, "title" | "notes" | "status">>;
      const updated = await tasksApi<Task>(
        `/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`,
        { method: "PATCH", body: JSON.stringify(patch) }
      );
      res.status(200).json(updated);
      return;
    }

    if (req.method === "DELETE") {
      await tasksApi<void>(
        `/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(taskId)}`,
        { method: "DELETE" }
      );
      res.status(204).end();
      return;
    }

    res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    const e = err as Error & { status?: number };
    res.status(e.status ?? 500).json({ error: e.message });
  }
}
