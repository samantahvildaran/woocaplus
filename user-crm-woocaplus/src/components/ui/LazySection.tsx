"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SkeletonWidget } from "@/components/ui/Skeleton";

type LazySectionProps = {
  children: ReactNode;
  className?: string;
  /** Keep placeholder height until visible */
  skeletonClassName?: string;
  /** How early to start loading before entering viewport */
  rootMargin?: string;
  /** If true, render children immediately (above-the-fold) */
  eager?: boolean;
};

/**
 * Mounts children only after the section intersects the viewport.
 * Until then shows a theme skeleton — no API calls from children.
 */
export default function LazySection({
  children,
  className,
  skeletonClassName = "h-full min-h-[300px] sm:min-h-[350px]",
  rootMargin = "200px",
  eager = false,
}: LazySectionProps) {
  const [visible, setVisible] = useState(eager);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (eager || visible) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, visible, rootMargin]);

  return (
    <div ref={ref} className={className}>
      {visible ? children : <SkeletonWidget className={skeletonClassName} />}
    </div>
  );
}
