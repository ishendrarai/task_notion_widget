import { FormEvent, useState } from "react";
import { setStoredKey } from "../api";

export default function KeyGate({ onUnlock }: { onUnlock: () => void }) {
  const [value, setValue] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setStoredKey(value.trim());
    onUnlock();
  }

  return (
    <div className="h-screen w-full flex items-center justify-center bg-parchment px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs bg-card border border-ink/10 rounded-lg p-5 shadow-sm"
      >
        <h1 className="font-display text-lg text-ink mb-1">Tasks</h1>
        <p className="text-xs text-ink/60 mb-4">
          Enter your access key to unlock this widget.
        </p>
        <input
          autoFocus
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Access key"
          className="w-full rounded border border-ink/15 bg-white px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
        <button
          type="submit"
          className="w-full rounded bg-accent text-white text-sm font-medium py-2 hover:bg-accent/90 transition"
        >
          Unlock
        </button>
      </form>
    </div>
  );
}
