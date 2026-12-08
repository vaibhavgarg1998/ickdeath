"use client";

import { useEffect, useRef, useState } from "react";
import { useAdminAuth } from "@/components/admin/AdminAuthProvider";
import {
  createFaqId,
  DEFAULT_FAQS,
  FAQ_ANSWER_MAX,
  FAQ_QUESTION_MAX,
  MAX_FAQ_ITEMS,
  saveFaqs,
  subscribeFaqs,
  type FaqItem,
  type FaqSource,
} from "@/lib/faq";

function saveError(err: Error): string {
  const code = "code" in err ? String((err as { code?: string }).code) : "";
  if (code === "permission-denied") {
    return "Publish the latest firestore.rules in Firebase, then save again.";
  }
  return err.message;
}

function moveItem(items: FaqItem[], index: number, direction: -1 | 1): FaqItem[] {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = items.slice();
  const [item] = next.splice(index, 1);
  if (!item) return items;
  next.splice(nextIndex, 0, item);
  return next;
}

export function AdminFaqPanel() {
  const { user, configured } = useAdminAuth();
  const [draft, setDraft] = useState<FaqItem[]>([]);
  const [source, setSource] = useState<FaqSource>("default");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const editing = useRef(false);

  useEffect(() => {
    if (!user || !configured) return;

    return subscribeFaqs(
      (next) => {
        if (!editing.current) {
          setDraft(next.items);
          setSource(next.source);
        }
        setReady(true);
        setError(null);
      },
      (err) => {
        if (!editing.current) {
          setDraft(DEFAULT_FAQS.map((item) => ({ ...item })));
          setSource("default");
        }
        setReady(true);
        setError(saveError(err));
      },
    );
  }, [user, configured]);

  function updateDraft(next: FaqItem[]) {
    editing.current = true;
    setSaved(false);
    setDraft(next);
  }

  function updateItem(id: string, patch: Partial<Pick<FaqItem, "question" | "answer">>) {
    updateDraft(
      draft.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  async function onSave() {
    setBusy(true);
    setSaved(false);
    setError(null);
    try {
      await saveFaqs(draft);
      editing.current = false;
      setSource("saved");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? saveError(err) : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-bebas)] text-3xl tracking-wide text-neon sm:text-4xl">
            FAQ
          </h1>
          <p className="mt-1 font-[family-name:var(--font-ibm-plex)] text-xs text-text-dim">
            Shown on the homepage · {draft.length} question
            {draft.length === 1 ? "" : "s"}
            {source === "default" ? " · starter copy, not saved yet" : ""}
          </p>
        </div>
        <button
          type="button"
          disabled={busy || draft.length >= MAX_FAQ_ITEMS}
          onClick={() =>
            updateDraft([
              ...draft,
              { id: createFaqId(), question: "", answer: "" },
            ])
          }
          className="h-10 border border-neon/50 px-4 font-[family-name:var(--font-anton)] text-xs uppercase tracking-wider text-neon disabled:opacity-50"
        >
          Add question
        </button>
      </div>

      {source === "default" && ready ? (
        <p className="mb-4 font-[family-name:var(--font-ibm-plex)] text-sm text-text-dim">
          These starter questions are on the site until you save. Edit them,
          then save to publish your own list.
        </p>
      ) : null}

      {!ready ? (
        <p className="font-[family-name:var(--font-ibm-plex)] text-sm text-text-dim">
          Loading questions…
        </p>
      ) : null}

      {error ? (
        <p className="mb-4 font-[family-name:var(--font-ibm-plex)] text-sm text-red-400">
          {error}
        </p>
      ) : null}

      {saved ? (
        <p className="mb-4 font-[family-name:var(--font-ibm-plex)] text-sm text-neon">
          {draft.length === 0
            ? "Saved. The homepage FAQ is hidden until you add a question."
            : "Saved. The homepage FAQ is updated."}
        </p>
      ) : null}

      <div className="space-y-4">
        {ready && draft.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-bg-elevated p-5 font-[family-name:var(--font-ibm-plex)] text-sm text-text-dim">
            No questions. The homepage FAQ stays hidden until you add one and
            save.
          </p>
        ) : null}

        {draft.map((item, index) => (
          <article
            key={item.id}
            className="rounded-xl border border-white/10 bg-bg-elevated p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-[family-name:var(--font-ibm-plex)] text-xs uppercase tracking-wider text-text-dim">
                {index + 1}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={index === 0}
                  aria-label={`Move question ${index + 1} up`}
                  onClick={() => updateDraft(moveItem(draft, index, -1))}
                  className="h-8 border border-white/15 px-2.5 text-xs text-text-dim disabled:opacity-30"
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={index === draft.length - 1}
                  aria-label={`Move question ${index + 1} down`}
                  onClick={() => updateDraft(moveItem(draft, index, 1))}
                  className="h-8 border border-white/15 px-2.5 text-xs text-text-dim disabled:opacity-30"
                >
                  Down
                </button>
                <button
                  type="button"
                  aria-label={`Remove question ${index + 1}`}
                  onClick={() =>
                    updateDraft(draft.filter((row) => row.id !== item.id))
                  }
                  className="h-8 border border-white/15 px-2.5 text-xs text-red-300"
                >
                  Remove
                </button>
              </div>
            </div>

            <label className="block">
              <span className="font-[family-name:var(--font-ibm-plex)] text-xs uppercase tracking-wider text-text-dim">
                Question
              </span>
              <input
                value={item.question}
                maxLength={FAQ_QUESTION_MAX}
                onChange={(event) =>
                  updateItem(item.id, { question: event.target.value })
                }
                className="mt-2 w-full rounded-lg border border-white/15 bg-bg px-3.5 py-3 font-[family-name:var(--font-ibm-plex)] text-sm text-white outline-none focus:border-neon"
              />
            </label>

            <label className="mt-3 block">
              <span className="font-[family-name:var(--font-ibm-plex)] text-xs uppercase tracking-wider text-text-dim">
                Answer
              </span>
              <textarea
                value={item.answer}
                maxLength={FAQ_ANSWER_MAX}
                rows={4}
                onChange={(event) =>
                  updateItem(item.id, { answer: event.target.value })
                }
                className="mt-2 w-full resize-y rounded-lg border border-white/15 bg-bg px-3.5 py-3 font-[family-name:var(--font-ibm-plex)] text-sm leading-relaxed text-white outline-none focus:border-neon"
              />
            </label>
          </article>
        ))}
      </div>

      <button
        type="button"
        disabled={busy || !ready}
        onClick={() => void onSave()}
        className="mt-6 flex h-12 w-full max-w-md items-center justify-center bg-neon font-[family-name:var(--font-anton)] text-sm uppercase tracking-[0.14em] text-bg disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save FAQ"}
      </button>
    </div>
  );
}
