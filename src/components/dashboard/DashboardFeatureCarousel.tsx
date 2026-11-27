import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent, ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const FEATURE_BANNER_AUTO_ADVANCE_MS = 120_000;

export interface DashboardFeatureSlide {
  id: string;
  label: string;
  content: ReactNode;
}

interface DashboardFeatureCarouselProps {
  slides: DashboardFeatureSlide[];
}

export function DashboardFeatureCarousel({ slides }: DashboardFeatureCarouselProps) {
  const [activeId, setActiveId] = useState(slides[0]?.id ?? '');
  const slidesRef = useRef(slides);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const ignoreNextClick = useRef(false);
  const reduceMotion = useReducedMotion();
  const slideIds = slides.map((slide) => slide.id).join('|');

  slidesRef.current = slides;

  const activeIndex = Math.max(0, slides.findIndex((slide) => slide.id === activeId));
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    const currentSlides = slidesRef.current;
    if (currentSlides.length > 0 && !currentSlides.some((slide) => slide.id === activeId)) {
      setActiveId(currentSlides[0].id);
    }
  }, [activeId, slideIds]);

  const moveBy = useCallback((direction: number) => {
    const currentSlides = slidesRef.current;
    if (currentSlides.length < 2) return;

    setActiveId((currentId) => {
      const currentIndex = currentSlides.findIndex((slide) => slide.id === currentId);
      const startIndex = currentIndex < 0 ? 0 : currentIndex;
      const nextIndex = (startIndex + direction + currentSlides.length) % currentSlides.length;
      return currentSlides[nextIndex].id;
    });
  }, []);

  useEffect(() => {
    if (slidesRef.current.length < 2) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') moveBy(1);
    }, FEATURE_BANNER_AUTO_ADVANCE_MS);

    return () => window.clearInterval(interval);
  }, [moveBy, slideIds]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 44 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    ignoreNextClick.current = true;
    moveBy(deltaX < 0 ? 1 : -1);
    window.setTimeout(() => {
      ignoreNextClick.current = false;
    }, 100);
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!ignoreNextClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    ignoreNextClick.current = false;
  };

  if (!activeSlide) return null;

  return (
    <section className="space-y-1.5" aria-label="Featured experiences">
      <div
        className="touch-pan-y select-none"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { pointerStart.current = null; }}
        onClickCapture={handleClickCapture}
      >
        <motion.div
          key={activeSlide.id}
          layout
          role="group"
          aria-roledescription="slide"
          aria-label={`${activeIndex + 1} of ${slides.length}: ${activeSlide.label}`}
          initial={reduceMotion ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
        >
          {activeSlide.content}
        </motion.div>
      </div>

      {slides.length > 1 && (
        <div className="flex items-center justify-between px-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-muted-foreground"
            onClick={() => moveBy(-1)}
            aria-label="Previous banner"
            title="Previous banner"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div className="flex items-center gap-1" role="group" aria-label="Choose a banner">
            {slides.map((slide, index) => (
              <Button
                key={slide.id}
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 p-0"
                onClick={() => setActiveId(slide.id)}
                aria-label={`Show ${slide.label}`}
                aria-pressed={slide.id === activeSlide.id}
                title={slide.label}
              >
                <span
                  className={`h-1.5 rounded-full transition-all ${slide.id === activeSlide.id ? 'w-5 bg-primary' : 'w-1.5 bg-muted-foreground/50'}`}
                  aria-hidden="true"
                />
                <span className="sr-only">{index + 1}</span>
              </Button>
            ))}
          </div>

          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-muted-foreground"
            onClick={() => moveBy(1)}
            aria-label="Next banner"
            title="Next banner"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </section>
  );
}