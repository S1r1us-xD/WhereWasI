import React, { useEffect, useRef } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation?: number;
  shouldRender: boolean;
  estimatedWidth: number;
  estimatedHeight: number;
  invertColors: boolean;
  isBookmarked: boolean;
  searchQuery?: string;
  activeMatchIndexOnPage?: number | null;
  searchScrollNonce?: number;
  onMeasure?: (pageNumber: number, width: number, height: number) => void;
}

export const PdfPageCanvas: React.FC<PdfPageCanvasProps> = React.memo(
  ({
    pdfDoc,
    pageNumber,
    scale,
    rotation = 0,
    shouldRender,
    estimatedWidth,
    estimatedHeight,
    invertColors,
    isBookmarked,
    searchQuery = "",
    activeMatchIndexOnPage = null,
    searchScrollNonce = 0,
    onMeasure,
  }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const textLayerRef = useRef<HTMLDivElement | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const renderKeyRef = useRef<string>("");

    const applySearchHighlights = () => {
      const textDiv = textLayerRef.current;
      if (!textDiv) return;

      const spans = Array.from(textDiv.querySelectorAll("span"));
      const q = searchQuery.trim().toLowerCase();

      // Clear previous highlights
      for (const sp of spans) {
        sp.classList.remove("pdf-search-hit", "pdf-search-hit-active");
      }
      if (!q) return;

      // Match individual spans AND also contiguous multi-span lines if query spans two text runs
      const matchedSpans: HTMLSpanElement[] = [];
      for (let i = 0; i < spans.length; i++) {
        const s1 = (spans[i].textContent || "").toLowerCase();
        if (s1.includes(q)) {
          spans[i].classList.add("pdf-search-hit");
          matchedSpans.push(spans[i]);
          continue;
        }
        // Check combined adjacent pair (handles words split across two PDF runs!)
        if (i + 1 < spans.length) {
          const combined = `${s1} ${(spans[i + 1].textContent || "").toLowerCase()}`;
          if (combined.includes(q) && !((spans[i + 1].textContent || "").toLowerCase().includes(q))) {
            spans[i].classList.add("pdf-search-hit");
            spans[i + 1].classList.add("pdf-search-hit");
            matchedSpans.push(spans[i]);
          }
        }
      }

      if (activeMatchIndexOnPage !== null && matchedSpans.length > 0) {
        const idx = Math.min(activeMatchIndexOnPage, matchedSpans.length - 1);
        const targetSpan = matchedSpans[Math.max(0, idx)];
        targetSpan.classList.add("pdf-search-hit-active");
        // Smoothly center the exact matched line inside the PDF reader viewport!
        targetSpan.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      }
    };

    useEffect(() => {
      if (!shouldRender) return;

      const targetKey = `${pageNumber}@${scale.toFixed(3)}@${rotation}`;
      if (renderKeyRef.current === targetKey) return;

      let cancelled = false;
      let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

      (async () => {
        try {
          const page = await pdfDoc.getPage(pageNumber);
          if (cancelled) return;

          const viewport = page.getViewport({ scale, rotation });
          const width = Math.round(viewport.width);
          const height = Math.round(viewport.height);

          if (frameRef.current) {
            frameRef.current.style.width = `${width}px`;
            frameRef.current.style.height = `${height}px`;
          }
          onMeasure?.(pageNumber, width, height);

          const canvas = canvasRef.current;
          if (!canvas) return;
          const ctx = canvas.getContext("2d", { alpha: false });
          if (!ctx) return;

          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${width}px`;
          canvas.style.height = `${height}px`;

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, viewport.width, viewport.height);

          renderTask = page.render({
            canvasContext: ctx,
            viewport,
          });

          await renderTask.promise;
          if (cancelled) return;
          renderKeyRef.current = targetKey;

          const textDiv = textLayerRef.current;
          if (textDiv) {
            textDiv.innerHTML = "";
            const textContent = await page.getTextContent();
            if (cancelled) return;

            const frag = document.createDocumentFragment();
            for (const item of textContent.items) {
              if (!("str" in item) || !item.str) continue;
              const tx = item.transform;
              const fontSize = Math.hypot(tx[2], tx[3]) * scale;
              if (fontSize < 2) continue;

              const [x, y] = viewport.convertToViewportPoint(tx[4], tx[5]);
              const span = document.createElement("span");
              span.textContent = item.str;
              span.style.left = `${x}px`;
              span.style.top = `${y - fontSize}px`;
              span.style.fontSize = `${fontSize}px`;
              span.style.fontFamily = "sans-serif";
              frag.appendChild(span);
            }
            textDiv.appendChild(frag);
            applySearchHighlights();
          }
        } catch (err: unknown) {
          if (
            err &&
            typeof err === "object" &&
            "name" in err &&
            (err as { name: string }).name === "RenderingCancelledException"
          ) {
            return;
          }
        }
      })();

      return () => {
        cancelled = true;
        if (renderTask) {
          try {
            renderTask.cancel();
          } catch {
            // ignore
          }
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pdfDoc, pageNumber, scale, rotation, shouldRender, onMeasure]);

    // Re-apply highlights & scroll directly to exact line whenever search query, active match, or rotation changes
    useEffect(() => {
      if (!shouldRender) return;
      const timer = window.setTimeout(() => {
        applySearchHighlights();
      }, 80);
      return () => window.clearTimeout(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchQuery, activeMatchIndexOnPage, searchScrollNonce, rotation, shouldRender]);

    useEffect(() => {
      if (!shouldRender && canvasRef.current) {
        renderKeyRef.current = "";
        canvasRef.current.width = 1;
        canvasRef.current.height = 1;
        if (textLayerRef.current) {
          textLayerRef.current.innerHTML = "";
        }
      }
    }, [shouldRender]);

    return (
      <div
        ref={frameRef}
        className={`pdf-page-frame ${invertColors ? "pdf-inverted" : ""}`}
        data-page-number={pageNumber}
        style={{
          width: `${Math.round(estimatedWidth)}px`,
          height: `${Math.round(estimatedHeight)}px`,
        }}
      >
        {isBookmarked && <div className="page-silk-ribbon" title="Bookmarked page" />}
        <canvas ref={canvasRef} />
        <div ref={textLayerRef} className="pdf-text-layer" />
        <div className="page-number-badge">{pageNumber}</div>
      </div>
    );
  }
);
