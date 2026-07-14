import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "../types";

export default function TaskItem({
  task,
  onToggle,
  onDelete,
  onUpdate,
  onAddSubtask,
  onIndent,
  onUnindent,
}: {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
  onUpdate: (patch: Partial<Pick<Task, "title" | "notes" | "status" | "due">>) => void;
  onAddSubtask?: (title: string) => void;
  onIndent?: () => void;
  onUnindent?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title?.replace(/^★ /, "") || "");
  const [notes, setNotes] = useState(task.notes || "");
  const [due, setDue] = useState(task.due ? task.due.substring(0, 10) : ""); 
  const [newSubtask, setNewSubtask] = useState("");

  const done = task.status === "completed";

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 1 : 0,
    position: "relative" as const,
  };

  const handleBlur = () => {
    let update: any = {};
    if (notes !== (task.notes || "")) update.notes = notes;
    if (due !== (task.due ? task.due.substring(0, 10) : "")) update.due = due ? new Date(due).toISOString() : undefined;
    
    if (editing) {
      const cleanOriginal = task.title.replace(/^★ /, "");
      if (editTitle !== cleanOriginal) {
        const hasStar = task.title.startsWith("★ ");
        update.title = hasStar ? `★ ${editTitle}` : editTitle;
      }
    }
    
    if (Object.keys(update).length > 0) {
      onUpdate(update);
    }
    setEditing(false);
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`group flex flex-col py-3 px-2 bg-parchment ${
        isDragging ? "shadow-md bg-card" : ""
      } ${task.parent ? "ml-8" : ""}`}
    >
      <div className="flex items-center gap-4">
        
        <div className="flex items-center gap-3">
          {!done ? (
            <button
              {...attributes}
              {...listeners}
              className="shrink-0 text-transparent group-hover:text-textsubtle cursor-grab active:cursor-grabbing w-3 h-5 flex items-center justify-center -ml-3 transition-colors"
            >
              ⋮⋮
            </button>
          ) : (
            <div className="w-3 -ml-3 shrink-0" />
          )}

          <button
            onClick={onToggle}
            aria-label={done ? "Mark as not done" : "Mark as done"}
            className={`shrink-0 w-[22px] h-[22px] flex items-center justify-center transition ${
              done ? "text-[#8AB4F8]" : "rounded-full border-[1.5px] border-textsubtle hover:border-ink"
            }`}
          >
            {done && (
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            )}
          </button>
        </div>

        {editing ? (
          <input
            autoFocus
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleBlur();
              if (e.key === "Escape") {
                setEditTitle(task.title.replace(/^★ /, "") || "");
                setEditing(false);
              }
            }}
            className="flex-1 min-w-0 bg-card border border-accent rounded px-2 py-0.5 text-base text-ink focus:outline-none"
          />
        ) : (
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <span
              onClick={() => setExpanded(!expanded)}
              onDoubleClick={() => {
                setEditTitle(task.title.replace(/^★ /, ""));
                setEditing(true);
              }}
              className={`text-base leading-snug break-words cursor-pointer select-none ${
                done ? "text-textsubtle line-through" : "text-ink"
              }`}
            >
              {task.title.replace(/^★ /, "") || "(untitled)"}
            </span>
            {done && task.completed && (
              <span className="text-[13px] text-textsubtle mt-0.5">
                Completed: {new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(task.completed))}
              </span>
            )}
          </div>
        )}

        {!done && (
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={onDelete} aria-label="Delete task" className="w-5 h-5 text-textsubtle hover:text-red-500 hidden group-hover:flex items-center justify-center">
              ✕
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                const isStarred = task.title.startsWith("★ ");
                const newTitle = isStarred ? task.title.slice(2) : `★ ${task.title}`;
                onUpdate({ title: newTitle });
              }}
              className={task.title.startsWith("★ ") ? "text-[#8AB4F8] hover:text-[#aecbfa]" : "text-textsubtle hover:text-ink"}
            >
              {task.title.startsWith("★ ") ? (
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-[22px] h-[22px]">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-[22px] h-[22px]">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              )}
            </button>
          </div>
        )}
      </div>

      {expanded && (
        <div className="pl-[3.25rem] pr-2 pt-2 pb-2 flex flex-col gap-1 border-t border-subtle mt-2">
          {/* Details Row */}
          <div className="flex items-start gap-4 py-2 text-textsubtle focus-within:text-ink transition-colors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 mt-1 shrink-0">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={handleBlur}
              placeholder="Add details"
              className="flex-1 text-sm bg-transparent border-none text-ink placeholder:text-textsubtle focus:outline-none resize-none min-h-[24px]"
              rows={notes ? 3 : 1}
            />
          </div>

          {/* Deadline Row */}
          <div className="flex items-center gap-4 py-2 text-textsubtle focus-within:text-ink transition-colors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              onBlur={handleBlur}
              className="flex-1 bg-transparent border-none text-sm text-ink focus:outline-none [color-scheme:dark]"
            />
          </div>

          {/* Subtasks Row (only for root tasks) */}
          {!task.parent && onAddSubtask && (
            <div className="flex items-center gap-4 py-2 text-textsubtle focus-within:text-ink transition-colors">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
                <polyline points="9 10 4 15 9 20"></polyline>
                <path d="M20 4v7a4 4 0 0 1-4 4H4"></path>
              </svg>
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add subtasks"
                className="flex-1 bg-transparent border-none text-sm text-ink focus:outline-none placeholder:text-textsubtle"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newSubtask.trim()) {
                    onAddSubtask(newSubtask.trim());
                    setNewSubtask("");
                  }
                }}
              />
            </div>
          )}

          {/* Shift / Move Row */}
          <div className="flex items-center gap-4 py-2 text-textsubtle transition-colors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0">
              <path d="M9 18l6-6-6-6"></path>
            </svg>
            <div className="flex gap-4">
              {!task.parent ? (
                <button 
                  onClick={onIndent} 
                  className="text-sm hover:text-ink text-left"
                  title="Make this a subtask of the task above it"
                >
                  Indent to subtask
                </button>
              ) : (
                <button 
                  onClick={onUnindent} 
                  className="text-sm hover:text-ink text-left"
                  title="Make this a main task"
                >
                  Unindent to main task
                </button>
              )}
            </div>
          </div>
          
        </div>
      )}
    </li>
  );
}
