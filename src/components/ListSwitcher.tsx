import { useState } from "react";
import type { TaskList } from "../types";

export default function ListSwitcher({
  lists,
  activeId,
  onSelect,
  onCreate,
  onDelete,
}: {
  lists: TaskList[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: (title: string) => void;
  onDelete?: (id: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [confirmDeleteList, setConfirmDeleteList] = useState<{id: string, title: string} | null>(null);

  if (creating) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) onCreate(title.trim());
          setTitle("");
          setCreating(false);
        }}
        className="flex gap-1 w-full"
      >
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => !title && setCreating(false)}
          placeholder="New list name"
          className="flex-1 min-w-0 text-sm rounded border border-subtle bg-card px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-accent"
        />
      </form>
    );
  }



  return (
    <div className="flex items-center gap-4 px-2 w-full">
      <button
        title="Starred tasks"
        onClick={() => onSelect("starred")}
        className={`shrink-0 flex items-center justify-center px-4 pb-2 border-b-2 transition-colors ${
          activeId === "starred" 
            ? "text-[#8AB4F8] border-[#8AB4F8]" 
            : "text-textsubtle border-transparent hover:bg-card/50"
        }`}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      </button>

      <div className="flex-1 flex overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap">
        {lists.map((l) => (
          <div
            key={l.id}
            className={`flex items-center border-b-2 transition-colors ${
              l.id === activeId 
                ? "text-[#8AB4F8] border-[#8AB4F8]" 
                : "text-textsubtle border-transparent hover:bg-card/50"
            }`}
          >
            <button
              onClick={() => onSelect(l.id)}
              className="px-4 py-2 text-sm font-medium"
            >
              {l.title}
            </button>
            {onDelete && l.id === activeId && l.id !== "starred" && (
              <button
                title="Delete this list"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmDeleteList({ id: l.id, title: l.title });
                }}
                className="pr-3 text-textsubtle hover:text-red-500 transition"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex shrink-0">
        <button
          title="New list"
          onClick={() => setCreating(true)}
          className="text-textsubtle hover:text-ink text-sm font-medium pr-2 pb-2 pl-2 whitespace-nowrap"
        >
          + New list
        </button>
      </div>

      {/* Custom Confirm Modal for iframe compatibility */}
      {confirmDeleteList && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="bg-card border border-subtle p-6 rounded-lg shadow-xl max-w-sm w-full">
            <h3 className="text-lg font-medium text-ink mb-2">Delete List</h3>
            <p className="text-textsubtle mb-6">
              Are you sure you want to delete the list "{confirmDeleteList.title}"?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteList(null)}
                className="px-4 py-2 text-sm font-medium text-textsubtle hover:text-ink transition bg-subtle/20 hover:bg-subtle/40 rounded"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onDelete) onDelete(confirmDeleteList.id);
                  setConfirmDeleteList(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded transition shadow-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
