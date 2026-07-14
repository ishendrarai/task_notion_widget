import type { Task, TaskList } from "./types";

const KEY_STORAGE = "notion-tasks-widget:access-key";

export function getStoredKey(): string | null {
  return localStorage.getItem(KEY_STORAGE);
}

export function setStoredKey(key: string) {
  localStorage.setItem(KEY_STORAGE, key);
}

export function clearStoredKey() {
  localStorage.removeItem(KEY_STORAGE);
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const key = getStoredKey();
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-access-key": key ?? "",
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    clearStoredKey();
    throw new ApiError(401, "Unauthorized — access key missing or wrong");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new ApiError(res.status, text || res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getLists: () => request<TaskList[]>("/api/lists"),

  createList: (title: string) =>
    request<TaskList>("/api/lists", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),

  deleteList: (listId: string) =>
    request<void>(`/api/lists?listId=${encodeURIComponent(listId)}`, {
      method: "DELETE",
    }),

  getTasks: async (listId: string) => {
    const tasks = await request<Task[]>(`/api/tasks?listId=${encodeURIComponent(listId)}`);
    return tasks.sort((a, b) => {
      const posA = a.position || "";
      const posB = b.position || "";
      if (posA < posB) return -1;
      if (posA > posB) return 1;
      return 0;
    });
  },

  createTask: (listId: string, title: string, parent?: string) => {
    const query = parent 
      ? `?listId=${encodeURIComponent(listId)}&parent=${encodeURIComponent(parent)}`
      : `?listId=${encodeURIComponent(listId)}`;
    return request<Task>(`/api/tasks${query}`, {
      method: "POST",
      body: JSON.stringify({ title }),
    });
  },

  updateTask: (
    listId: string,
    taskId: string,
    patch: Partial<Pick<Task, "title" | "notes" | "status" | "due">>
  ) =>
    request<Task>(
      `/api/task?listId=${encodeURIComponent(listId)}&taskId=${encodeURIComponent(
        taskId
      )}`,
      { method: "PATCH", body: JSON.stringify(patch) }
    ),

  deleteTask: (listId: string, taskId: string) =>
    request<void>(
      `/api/task?listId=${encodeURIComponent(listId)}&taskId=${encodeURIComponent(
        taskId
      )}`,
      { method: "DELETE" }
    ),

  moveTask: (
    listId: string,
    taskId: string,
    opts: { previous?: string; destinationList?: string; parent?: string }
  ) =>
    request<Task>(`/api/task-move`, {
      method: "POST",
      body: JSON.stringify({ listId, taskId, ...opts }),
    }),
};

export { ApiError };
