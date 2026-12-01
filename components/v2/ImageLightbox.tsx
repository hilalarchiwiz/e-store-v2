"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Zoom, Keyboard } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import SiteIcon from "@/components/v2/SiteIcon";

import "swiper/css";
import "swiper/css/zoom";

interface ImageLightboxProps {
  images: string[];
  initialIndex?: number;
  alt?: string;
  open: boolean;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}

const HOLD_DELAY_MS = 350;
const HOLD_MOVE_TOLERANCE_PX = 10;

/**
 * Full-screen image viewer.
 * - Swipe left/right (or arrows / keyboard) to move between images
 * - Press & hold, double-tap, or pinch to zoom; drag to pan while zoomed
 * - Close with the X button, Escape, or tapping the dark backdrop
 */
export default function ImageLightbox({
  images,
  initialIndex = 0,
  alt = "",
  open,
  onClose,
  onIndexChange,
}: ImageLightboxProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const swiperRef = useRef<SwiperType | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStart = useRef<{ x: number; y: number } | null>(null);

  // Lock page scroll + Escape to close
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const clearHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    holdStart.current = null;
  };

  useEffect(() => clearHold, []);

  // Press-and-hold to zoom in at the finger/cursor position
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return; // ignore 2nd finger (pinch handled by Swiper)
    const swiper = swiperRef.current;
    if (!swiper || swiper.zoom.scale > 1) return;
    const { pageX, pageY, target } = e;
    holdStart.current = { x: e.clientX, y: e.clientY };
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      if (swiper.zoom.scale > 1) return;
      // Swiper's zoom.in accepts an event-like object and zooms around pageX/pageY
      (swiper.zoom.in as unknown as (e: unknown) => void)({
        pageX,
        pageY,
        target,
      });
      if (navigator.vibrate) navigator.vibrate(10);
    }, HOLD_DELAY_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!holdStart.current) return;
    const dx = e.clientX - holdStart.current.x;
    const dy = e.clientY - holdStart.current.y;
    if (Math.hypot(dx, dy) > HOLD_MOVE_TOLERANCE_PX) clearHold(); // it's a swipe, not a hold
  };

  if (!open || typeof document === "undefined" || images.length === 0)
    return null;

  const total = images.length;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] bg-black/95 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
    >
      {/* Top bar */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 pointer-events-none">
        <span className="pointer-events-auto text-white/90 text-sm font-semibold bg-white/10 backdrop-blur px-3 py-1 rounded-full">
          {activeIndex + 1} / {total}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          className="pointer-events-auto size-10 sm:size-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center backdrop-blur transition-colors"
        >
          <SiteIcon className="text-[20px]">close</SiteIcon>
        </button>
      </div>

      {/* Slides */}
      <div
        className="flex-1 min-h-0"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={clearHold}
        onPointerCancel={clearHold}
        onPointerLeave={clearHold}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Swiper
          modules={[Zoom, Keyboard]}
          initialSlide={initialIndex}
          zoom={{ maxRatio: 3, minRatio: 1, toggle: true }}
          keyboard={{ enabled: true }}
          spaceBetween={16}
          className="h-full w-full"
          onSwiper={(s) => {
            swiperRef.current = s;
          }}
          onSlideChange={(s) => {
            clearHold();
            setActiveIndex(s.activeIndex);
            onIndexChange?.(s.activeIndex);
          }}
          onZoomChange={(_s, scale) => setIsZoomed(scale > 1)}
          onClick={(s, e) => {
            // Tap on the empty backdrop (not the image) closes when not zoomed
            const target = (e as Event).target as HTMLElement | null;
            if (s.zoom.scale === 1 && target && target.tagName !== "IMG") onClose();
          }}
        >
          {images.map((src, idx) => (
            <SwiperSlide key={`${src}-${idx}`} className="!flex items-center justify-center">
              <div className="swiper-zoom-container">
                <img
                  src={src}
                  alt={alt ? `${alt} – image ${idx + 1}` : `Image ${idx + 1}`}
                  draggable={false}
                  className="max-h-[calc(100dvh-140px)] max-w-full object-contain select-none [-webkit-touch-callout:none]"
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* Desktop arrows */}
      {total > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => swiperRef.current?.slidePrev()}
            disabled={activeIndex === 0}
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 size-12 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center backdrop-blur transition disabled:opacity-30 disabled:pointer-events-none"
          >
            <SiteIcon className="text-[20px]">chevron_left</SiteIcon>
          </button>
          <button
            type="button"
            aria-label="Next image"
            onClick={() => swiperRef.current?.slideNext()}
            disabled={activeIndex === total - 1}
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 size-12 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center backdrop-blur transition disabled:opacity-30 disabled:pointer-events-none"
          >
            <SiteIcon className="text-[20px]">chevron_right</SiteIcon>
          </button>
        </>
      )}

      {/* Bottom: dots + hint */}
      <div className="absolute bottom-0 inset-x-0 z-20 flex flex-col items-center gap-2 pb-5 pointer-events-none">
        {total > 1 && (
          <div className="flex gap-1.5">
            {images.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${idx === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/40"}`}
              />
            ))}
          </div>
        )}
        <p className="text-white/60 text-xs">
          {isZoomed
            ? "Drag to move · double-tap to zoom out"
            : "Hold, double-tap or pinch to zoom"}
        </p>
      </div>
    </div>,
    document.body,
  );
}
