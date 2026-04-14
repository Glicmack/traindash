import { clsx } from "clsx";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={clsx("shimmer rounded-md", className)} />
  );
}

export function SkeletonRows({ count = 3, height = "h-4" }: { count?: number; height?: string }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={clsx(height, i === count - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}
