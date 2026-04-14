"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { X } from "lucide-react";
import { clsx } from "clsx";
import { Card } from "../ui/Card";
import { listMedia, mediaFileUrl } from "@/lib/api";
import type { MediaItem } from "@/lib/types";

interface MediaGalleryProps {
  runId: string;
  mediaTags: Record<string, number[]>;       // tag -> sorted steps with media
}

export function MediaGallery({ runId, mediaTags }: MediaGalleryProps) {
  const tags = useMemo(() => Object.keys(mediaTags), [mediaTags]);
  const [activeTag, setActiveTag] = useState<string>(tags[0] ?? "");
  useEffect(() => {
    if (tags.length > 0 && !tags.includes(activeTag)) setActiveTag(tags[0]);
  }, [tags, activeTag]);

  if (tags.length === 0) {
    return (
      <Card title="Media">
        <div className="text-white/40 text-sm">No images or videos logged yet.</div>
      </Card>
    );
  }

  return (
    <Card title="Media">
      <div className="flex border-b border-panel-border mb-4 -mx-1 overflow-x-auto">
        {tags.map((t) => (
          <button
            key={t}
            onClick={() => setActiveTag(t)}
            className={clsx(
              "px-3 py-1.5 text-xs font-mono transition-colors whitespace-nowrap",
              activeTag === t
                ? "text-accent border-b-2 border-accent -mb-px"
                : "text-white/50 hover:text-white/80"
            )}
          >
            {t} <span className="opacity-50">({mediaTags[t].length})</span>
          </button>
        ))}
      </div>
      {activeTag && <TagView runId={runId} tag={activeTag} steps={mediaTags[activeTag] || []} />}
    </Card>
  );
}

interface TagViewProps {
  runId: string;
  tag: string;
  steps: number[];
}

function TagView({ runId, tag, steps }: TagViewProps) {
  // If we know steps via media_update, use the latest. Otherwise, fetch list.
  const [allItems, setAllItems] = useState<MediaItem[]>([]);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [pinned, setPinned] = useState<boolean>(false);
  const pinnedAt = useRef<number>(0);
  const [modalItem, setModalItem] = useState<MediaItem | null>(null);

  // Re-fetch the full list when this tag becomes active OR when steps change (new step appeared).
  useEffect(() => {
    let cancelled = false;
    listMedia(runId, { tag })
      .then((res) => {
        if (cancelled) return;
        setAllItems(res.items);
        // Reset selectedStep if there are items
        if (res.items.length > 0) {
          if (!pinned || Date.now() - pinnedAt.current > 5000) {
            const latest = res.items[res.items.length - 1].step;
            setSelectedStep(latest);
            setPinned(false);
          }
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [runId, tag, steps.length]);

  const itemsForStep = useMemo(() => {
    if (selectedStep == null) return [];
    return allItems.filter((it) => it.step === selectedStep);
  }, [allItems, selectedStep]);

  const distinctSteps = useMemo(() => {
    const s = new Set<number>();
    allItems.forEach((it) => s.add(it.step));
    return Array.from(s).sort((a, b) => a - b);
  }, [allItems]);

  if (allItems.length === 0) {
    return <div className="text-white/40 text-sm">Loading…</div>;
  }

  const onScrub = (val: number) => {
    setSelectedStep(val);
    setPinned(true);
    pinnedAt.current = Date.now();
  };

  const isVideo = itemsForStep.length > 0 && itemsForStep[0].media_type === "video";

  return (
    <div className="space-y-4">
      {/* Step scrubber */}
      {distinctSteps.length > 1 && (
        <div className="flex items-center gap-3 text-xs font-mono text-white/60">
          <span>step</span>
          <input
            type="range"
            min={0}
            max={distinctSteps.length - 1}
            value={selectedStep != null ? distinctSteps.indexOf(selectedStep) : 0}
            onChange={(e) => onScrub(distinctSteps[parseInt(e.target.value)])}
            className="flex-1 accent-accent"
          />
          <span className="text-accent">{selectedStep}</span>
          <span className="text-white/30">/ {distinctSteps[distinctSteps.length - 1]}</span>
          {pinned && (
            <button
              onClick={() => { setPinned(false); setSelectedStep(distinctSteps[distinctSteps.length - 1]); }}
              className="text-[10px] text-warn hover:text-accent border border-warn/40 rounded px-1.5 py-0.5"
              title="Resume auto-jump to latest step"
            >
              live
            </button>
          )}
        </div>
      )}

      {/* Media */}
      {isVideo ? (
        <div className="rounded-md overflow-hidden border border-panel-border bg-black">
          <video
            controls
            src={mediaFileUrl(itemsForStep[0].url)}
            className="w-full max-h-[500px] object-contain"
          />
          {itemsForStep[0].caption && (
            <div className="px-3 py-2 text-xs text-white/60 font-mono">{itemsForStep[0].caption}</div>
          )}
        </div>
      ) : (
        <div className={clsx(
          "grid gap-2",
          itemsForStep.length === 1 ? "grid-cols-1" :
          itemsForStep.length === 2 ? "grid-cols-2" :
          itemsForStep.length <= 4 ? "grid-cols-2 sm:grid-cols-2 md:grid-cols-4" :
          "grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        )}>
          {itemsForStep.map((it) => (
            <button
              key={it.filename}
              onClick={() => setModalItem(it)}
              className="block rounded-md overflow-hidden border border-panel-border bg-black/40 hover:border-accent/60 transition-colors group"
            >
              <img
                src={mediaFileUrl(it.url)}
                alt={it.caption || it.filename}
                className="w-full h-full object-contain max-h-[200px]"
              />
              {it.caption && (
                <div className="px-2 py-1 text-[10px] text-white/50 font-mono truncate">{it.caption}</div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-8"
          onClick={() => setModalItem(null)}
        >
          <div className="relative max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setModalItem(null)}
              className="absolute -top-10 right-0 text-white/60 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={mediaFileUrl(modalItem.url)}
              alt={modalItem.caption || modalItem.filename}
              className="max-w-full max-h-[85vh] object-contain rounded-md border border-panel-border"
            />
            <div className="mt-2 font-mono text-xs text-white/60 flex justify-between">
              <span>step {modalItem.step} · {modalItem.tag}</span>
              <span>{modalItem.caption}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
