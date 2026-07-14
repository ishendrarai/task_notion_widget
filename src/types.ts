export interface TaskList {
  id: string;
  title: string;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  status: "needsAction" | "completed";
  due?: string;
  position: string;
  parent?: string;
  completed?: string;
  listId?: string;
}
