import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAccessKey } from "./_lib/auth.js";
import { tasksApi } from "./_lib/google.js";
import type { Task } from "../src/types";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireAccessKey(req, res)) return;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const { listId, taskId, previous, destinationList, parent } = req.body as {
    listId: string;
    taskId: string;
    previous?: string; // id of the task this one should follow; omit to move to top
    destinationList?: string; // move to a different task list entirely
    parent?: string; // id of the new parent task
  };

  if (!listId || !taskId) {
    res.status(400).json({ error: "listId and taskId are required" });
    return;
  }

  const params = new URLSearchParams();
  if (previous) params.set("previous", previous);
  if (destinationList) params.set("destinationTasklist", destinationList);
  if (parent) params.set("parent", parent);

  try {
    const moved = await tasksApi<Task>(
      `/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(
        taskId
      )}/move?${params.toString()}`,
      { method: "POST" }
    );
    res.status(200).json(moved);
  } catch (err) {
    const e = err as Error & { status?: number };
    res.status(e.status ?? 500).json({ error: e.message });
  }
}
