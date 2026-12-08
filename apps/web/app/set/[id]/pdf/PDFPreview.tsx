"use client";

import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const GAP = 24;
// Room under a fitted page for the zoom controls.
const TOOLBAR_SPACE = 64;
// A PDF point is 1/72 inch and a CSS pixel 1/96, so 100% is the page at its printed size.
const ACTUAL_SIZE = 96 / 72;
const ZOOM_STEPS = [50, 75, 100, 125, 150, 200, 300];

// Draws the generated PDF itself, so the preview is exactly the file that downloads. Each page fits
// whole into the pane until the reader zooms. A new version is drawn off screen and swapped in when
// every page is done, so changing an option or the zoom never blanks or flashes the preview.
export default function PDFPreview({ url, label }: { url: string | null; label: string }) {
  const paneRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState<"fit" | number>("fit");
  const [fitPercent, setFitPercent] = useState(100);
  const [shownUrl, setShownUrl] = useState<string | null>(null);

  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    let t: ReturnType<typeof setTimeout>;
    const observer = new ResizeObserver(([entry]) => {
      clearTimeout(t);
      t = setTimeout(() => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }), 100);
    });
    observer.observe(pane);
    return () => {
      clearTimeout(t);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!url || !size) return;
    let cancelled = false;
    const task = getDocument(url);
    (async () => {
      try {
        const pdf = await task.promise;
        const ratio = window.devicePixelRatio || 1;
        const canvases: HTMLCanvasElement[] = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const fit = Math.min((size.width - GAP * 2) / base.width, (size.height - GAP - TOOLBAR_SPACE) / base.height);
          if (n === 1) setFitPercent(Math.round((fit / ACTUAL_SIZE) * 100));
          const scale = zoom === "fit" ? fit : (zoom / 100) * ACTUAL_SIZE;
          const viewport = page.getViewport({ scale: scale * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
          canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
          canvas.className = "bg-white shadow-lg";
          await page.render({ canvas, viewport }).promise;
          if (cancelled) return;
          canvases.push(canvas);
        }
        if (cancelled) return;
        pagesRef.current?.replaceChildren(...canvases);
        setShownUrl(url);
      } catch {
        // A newer version replaced this one (its file is already gone); that one draws instead.
      }
    })();
    return () => {
      cancelled = true;
      task.destroy();
    };
  }, [url, size, zoom]);

  const percent = zoom === "fit" ? fitPercent : zoom;
  const smaller = [...ZOOM_STEPS].reverse().find((z) => z < percent);
  const larger = ZOOM_STEPS.find((z) => z > percent);

  return (
    <div className="relative h-full w-full">
      <div ref={paneRef} className="h-full w-full overflow-auto">
        <div
          ref={pagesRef}
          role="img"
          aria-label={label}
          data-rendered-url={shownUrl ?? undefined}
          className="flex w-max min-w-full flex-col items-center gap-6 px-6 pt-6 pb-16"
        />
      </div>
      {!shownUrl && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500">Generating preview…</div>
      )}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-zinc-200 bg-white px-1.5 py-1 shadow-md">
        <button
          onClick={() => smaller && setZoom(smaller)}
          disabled={!smaller}
          aria-label="Zoom out"
          className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14" /></svg>
        </button>
        <span className="w-12 text-center text-xs font-semibold tabular-nums text-zinc-700">{percent}%</span>
        <button
          onClick={() => larger && setZoom(larger)}
          disabled={!larger}
          aria-label="Zoom in"
          className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <button
          onClick={() => setZoom("fit")}
          disabled={zoom === "fit"}
          className="rounded-full px-3 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 disabled:text-zinc-400 disabled:hover:bg-transparent"
        >
          Fit page
        </button>
      </div>
    </div>
  );
}
