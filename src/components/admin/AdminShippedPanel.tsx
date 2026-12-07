"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";
import {
  formatShippedCount,
  setShippedPackages,
  subscribeShippedPackages,
} from "@/lib/shipped-packages";

function saveError(err: Error): string {
  const code = "code" in err ? String((err as { code?: string }).code) : "";
  if (code === "permission-denied") {
    return "Publish the latest firestore.rules in Firebase, then save again.";
  }
  return err.message;
}

export function AdminShippedPanel() {
  const { user, configured } = useAdminAuth();
  const [count, setCount] = useState(0);
  const [draft, setDraft] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const editing = useRef(false);

  useEffect(() => {
    if (!user || !configured) return;

    return subscribeShippedPackages(
      (next) => {
        setCount(next);
        if (!editing.current) setDraft(String(next));
        setError(null);
      },
      (err) => setError(saveError(err)),
    );
  }, [user, configured]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = Number(draft.trim());
    setBusy(true);
    setSaved(false);
    setError(null);
    try {
      await setShippedPackages(next);
      editing.current = false;
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? saveError(err) : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-[family-name:var(--font-bebas)] text-3xl tracking-wide text-neon sm:text-4xl">
          Packages shipped
        </h1>
        <p className="mt-1 font-[family-name:var(--font-ibm-plex)] text-xs text-text-dim">
          Shown on the storefront · currently {formatShippedCount(count)}
        </p>
      </div>

      <form
        onSubmit={(event) => void onSubmit(event)}
        className="max-w-md rounded-xl border border-white/10 bg-bg-elevated p-5"
      >
        <label
          htmlFor="shipped-count"
          className="font-[family-name:var(--font-ibm-plex)] text-xs uppercase tracking-wider text-text-dim"
        >
          Total packages shipped
        </label>
        <input
          id="shipped-count"
          inputMode="numeric"
          required
          value={draft}
          onChange={(event) => {
            editing.current = true;
            setDraft(event.target.value.replace(/[^\d]/g, ""));
            setSaved(false);
          }}
          className="mt-2 w-full rounded-lg border border-white/15 bg-bg px-3.5 py-3 font-[family-name:var(--font-ibm-plex)] text-lg text-white outline-none focus:border-neon"
        />
        {error ? (
          <p className="mt-3 font-[family-name:var(--font-ibm-plex)] text-sm text-red-400">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p className="mt-3 font-[family-name:var(--font-ibm-plex)] text-sm text-neon">
            Saved. The homepage will show {formatShippedCount(Number(draft) || 0)}.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="mt-4 flex h-12 w-full items-center justify-center bg-neon font-[family-name:var(--font-anton)] text-sm uppercase tracking-[0.14em] text-bg disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save count"}
        </button>
      </form>
    </div>
  );
}
