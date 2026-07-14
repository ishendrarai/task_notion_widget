import { FormEvent, useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { api, getStoredKey, ApiError } from "./api";
import type { Task, TaskList } from "./types";
import KeyGate from "./components/KeyGate";
import ListSwitcher from "./components/ListSwitcher";
import TaskItem from "./components/TaskItem";

export default function App() {
  const [unlocked, setUnlocked] = useState(!!getStoredKey());

  if (!unlocked) {
    return <KeyGate onUnlock={() => setUnlocked(true)} />;
  }
  return <TaskBoard onAuthError={() => setUnlocked(false)} />;
}

function TaskBoard({ onAuthError }: { onAuthError: () => void }) {
  const [lists, setLists] = useState<TaskList[]>([]);
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    loadLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeListId) loadTasks(activeListId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeListId]);

  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      onAuthError();
      return;
    }
    setError(err instanceof Error ? err.message : "Something went wrong");
  }

  async function loadLists() {
    try {
      setLoading(true);
      const data = await api.getLists();
      setLists(data);
      setActiveListId((prev) => prev ?? data[0]?.id ?? null);
      setError(null);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadTasks(listId: string) {
    try {
      setLoading(true);

      if (listId === "starred") {
        const currentLists = lists.length > 0 ? lists : await api.getLists();
        const results = await Promise.all(currentLists.map(async (l) => {
          const t = await api.getTasks(l.id);
          return t.map(task => ({ ...task, listId: l.id }));
        }));
        const allTasks = results.flat();
        const starred = allTasks.filter(t => t.title.startsWith("★ "));
        setTasks(starred);
        setError(null);
        return;
      }

      const data = await api.getTasks(listId);
      const dataWithList = data.map(t => ({ ...t, listId }));
      
      const rootTasks = dataWithList.filter(t => !t.parent);
      const subTasks = dataWithList.filter(t => t.parent);
      const organizedTasks: Task[] = [];
      
      rootTasks.forEach(root => {
        organizedTasks.push(root);
        const children = subTasks.filter(t => t.parent === root.id);
        organizedTasks.push(...children);
      });
      // Add any orphaned subtasks just in case
      subTasks.filter(t => !rootTasks.some(r => r.id === t.parent)).forEach(orphan => organizedTasks.push(orphan));

      setTasks(organizedTasks);
      setError(null);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateList(title: string) {
    try {
      const created = await api.createList(title);
      setLists((prev) => [...prev, created]);
      setActiveListId(created.id);
    } catch (err) {
      handleError(err);
    }
  }

  async function handleDeleteList(listId: string) {
    try {
      await api.deleteList(listId);
      setLists((prev) => prev.filter((l) => l.id !== listId));
      if (activeListId === listId) {
        const remaining = lists.filter((l) => l.id !== listId);
        const nextId = remaining.length > 0 ? remaining[0].id : null;
        setActiveListId(nextId);
        if (nextId) loadTasks(nextId);
        else setTasks([]);
      }
    } catch (err) {
      handleError(err);
    }
  }

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!activeListId || !newTitle.trim()) return;
    const title = newTitle.trim();
    
    const targetListId = activeListId === "starred" ? (lists[0]?.id) : activeListId;
    if (!targetListId) return;
    const finalTitle = (activeListId === "starred" && !title.startsWith("★ ")) ? `★ ${title}` : title;

    setNewTitle("");
    setIsAdding(false);
    try {
      const created = await api.createTask(targetListId, finalTitle);
      const createdWithList = { ...created, listId: targetListId };
      setTasks((prev) => [createdWithList, ...prev]);
    } catch (err) {
      handleError(err);
    }
  }

  async function handleAddSubtask(parentId: string, title: string, listId?: string) {
    if (!title.trim()) return;
    const targetList = listId || activeListId;
    if (!targetList) return;
    try {
      const created = await api.createTask(targetList, title.trim(), parentId);
      const createdWithList = { ...created, listId: targetList };
      setTasks(prev => {
        const result = [...prev];
        const parentIdx = result.findIndex(t => t.id === parentId);
        if (parentIdx === -1) return prev;
        
        let insertIdx = parentIdx + 1;
        while (insertIdx < result.length && result[insertIdx].parent === parentId) {
          insertIdx++;
        }
        result.splice(insertIdx, 0, createdWithList);
        return result;
      });
    } catch (err) {
      handleError(err);
    }
  }

  async function handleToggle(task: Task) {
    const targetList = task.listId || activeListId;
    if (!targetList) return;
    const nextStatus = task.status === "completed" ? "needsAction" : "completed";
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { 
        ...t, 
        status: nextStatus,
        completed: nextStatus === "completed" ? new Date().toISOString() : undefined
      } : t))
    );
    try {
      await api.updateTask(targetList, task.id, { status: nextStatus });
      // If we unstar it while in "starred" view? We should keep it until refresh or remove? 
      // If it's a star toggle, it happens in handleUpdateTask, not here.
    } catch (err) {
      handleError(err);
      if (activeListId) loadTasks(activeListId);
    }
  }

  async function handleDelete(task: Task) {
    const targetList = task.listId || activeListId;
    if (!targetList) return;
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    try {
      await api.deleteTask(targetList, task.id);
    } catch (err) {
      handleError(err);
      if (activeListId) loadTasks(activeListId);
    }
  }

  async function handleUpdateTask(
    taskId: string,
    patch: Partial<Pick<Task, "title" | "notes" | "status" | "due">>,
    listId?: string
  ) {
    const targetList = listId || activeListId;
    if (!targetList) return;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
    try {
      await api.updateTask(targetList, taskId, patch);
    } catch (err) {
      handleError(err);
      if (activeListId) loadTasks(activeListId);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    if (activeListId === "starred") return;
    const { active, over } = event;
    if (!activeListId || !over || active.id === over.id) return;

    const oldIndex = tasks.findIndex((t) => t.id === active.id);
    const newIndex = tasks.findIndex((t) => t.id === over.id);
    const activeTask = tasks[oldIndex];
    const overTask = tasks[newIndex];

    // Update parent to match the drop target's parent
    if (activeTask.parent !== overTask.parent) {
      activeTask.parent = overTask.parent;
    }

    const reordered = arrayMove(tasks, oldIndex, newIndex);
    setTasks(reordered);

    // Calculate previous by looking at the tasks with the SAME parent
    const sameParentTasks = reordered.filter(t => t.parent === activeTask.parent);
    const newIndexInSameParent = sameParentTasks.findIndex(t => t.id === activeTask.id);
    
    let previous: string | undefined;
    if (newIndexInSameParent > 0) {
      previous = sameParentTasks[newIndexInSameParent - 1].id;
    }

    try {
      await api.moveTask(activeListId, active.id as string, { previous, parent: activeTask.parent });
    } catch (err) {
      handleError(err);
      loadTasks(activeListId);
    }
  }

  async function handleIndentTask(task: Task) {
    const targetList = task.listId || activeListId;
    if (!targetList || task.parent) return; // Only indent root tasks
    const currentIndex = tasks.findIndex(t => t.id === task.id);
    if (currentIndex <= 0) return;

    // Find the previous root task
    let prevRootIndex = currentIndex - 1;
    while (prevRootIndex >= 0 && tasks[prevRootIndex].parent) {
      prevRootIndex--;
    }
    if (prevRootIndex < 0) return;

    const parentTask = tasks[prevRootIndex];
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, parent: parentTask.id } : t));

    try {
      await api.moveTask(targetList, task.id, { parent: parentTask.id });
    } catch (err) {
      handleError(err);
      if (activeListId) loadTasks(activeListId);
    }
  }

  async function handleUnindentTask(task: Task) {
    const targetList = task.listId || activeListId;
    if (!targetList || !task.parent) return; // Only unindent subtasks
    
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, parent: "" } : t));

    try {
      await api.moveTask(targetList, task.id, { parent: "" });
    } catch (err) {
      handleError(err);
      if (activeListId) loadTasks(activeListId);
    }
  }

  const activeTasks = tasks.filter(t => t.status !== "completed");
  const completedTasks = tasks.filter(t => t.status === "completed");

  return (
    <div className="min-h-screen bg-parchment flex flex-col text-ink font-body">
      <header className="pt-4 pb-0 border-b border-subtle bg-parchment">
        <ListSwitcher
          lists={lists}
          activeId={activeListId}
          onSelect={(id) => {
            setActiveListId(id);
            loadTasks(id);
          }}
          onCreate={handleCreateList}
          onDelete={handleDeleteList}
        />
      </header>

      {error && (
        <div className="mx-3 mt-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded px-2 py-1">
          {error}
        </div>
      )}

      <main className="flex-1 overflow-y-auto px-3">
        {loading && tasks.length === 0 ? (
          <p className="text-sm text-textsubtle py-6 text-center">Loading…</p>
        ) : tasks.length === 0 && !isAdding ? (
          <p className="text-sm text-textsubtle py-6 text-center">
            No tasks yet — add one below.
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={activeTasks} strategy={verticalListSortingStrategy}>
              <ul className={completedTasks.length === 0 ? "pb-24" : "pb-4"}>
                {isAdding && (
                  <li className="flex flex-col py-3 px-2 border-b border-subtle bg-parchment">
                    <form onSubmit={handleAddTask} className="flex gap-2">
                      <input
                        autoFocus
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        onBlur={() => {
                          if (!newTitle.trim()) setIsAdding(false);
                        }}
                        placeholder="New task..."
                        className="flex-1 min-w-0 bg-card border border-accent rounded px-2 py-1 text-base text-ink focus:outline-none"
                      />
                    </form>
                  </li>
                )}
                {activeTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={() => handleToggle(task)}
                    onDelete={() => handleDelete(task)}
                    onUpdate={(patch) => handleUpdateTask(task.id, patch, task.listId)}
                    onAddSubtask={(title) => handleAddSubtask(task.id, title, task.listId)}
                    onIndent={activeListId === "starred" ? undefined : () => handleIndentTask(task)}
                    onUnindent={activeListId === "starred" ? undefined : () => handleUnindentTask(task)}
                  />
                ))}
              </ul>
            </SortableContext>
            
            {completedTasks.length > 0 && (
              <details className="pb-24">
                <summary className="cursor-pointer py-3 px-4 font-medium text-textsubtle border-t border-subtle select-none hover:bg-card transition-colors">
                  Completed ({completedTasks.length})
                </summary>
                <ul>
                  {completedTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggle={() => handleToggle(task)}
                      onDelete={() => handleDelete(task)}
                      onUpdate={(patch) => handleUpdateTask(task.id, patch, task.listId)}
                    />
                  ))}
                </ul>
              </details>
            )}
          </DndContext>
        )}
      </main>

      <button
        onClick={() => setIsAdding(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[#202124] rounded-full shadow-lg shadow-black/40 flex items-center justify-center hover:scale-105 active:scale-95 transition"
        title="Add new task"
      >
        <svg viewBox="0 0 36 36" className="w-[36px] h-[36px]">
          <path fill="#34A853" d="M16 16v10h4V16z" />
          <path fill="#4285F4" d="M20 16h10v4H20z" />
          <path fill="#FBBC04" d="M6 16h10v4H6z" />
          <path fill="#EA4335" d="M16 6h4v10h-4z" />
          <path fill="#4285F4" d="M16 16h4v4h-4z" />
        </svg>
      </button>
    </div>
  );
}
