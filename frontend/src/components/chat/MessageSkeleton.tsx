export default function MessageSkeleton() {
  return (
    <div className="flex flex-col gap-5 py-4">
      <div className="flex items-start gap-3">
        <div className="skeleton-shimmer h-9 w-9 shrink-0 rounded-full" />
        <div className="flex flex-col gap-2">
          <div className="skeleton-shimmer h-3 w-24 rounded-full" />
          <div className="skeleton-shimmer h-12 w-64 rounded-2xl sm:w-80" />
          <div className="skeleton-shimmer h-10 w-48 rounded-2xl" />
        </div>
      </div>

      <div className="flex flex-col items-end gap-2">
        <div className="skeleton-shimmer h-12 w-56 rounded-2xl sm:w-72" />
        <div className="skeleton-shimmer h-3 w-16 rounded-full" />
      </div>

      <div className="flex items-start gap-3">
        <div className="skeleton-shimmer h-9 w-9 shrink-0 rounded-full" />
        <div className="flex flex-col gap-2">
          <div className="skeleton-shimmer h-3 w-20 rounded-full" />
          <div className="skeleton-shimmer h-16 w-72 rounded-2xl sm:w-96" />
        </div>
      </div>

      <div className="flex flex-col items-end gap-2">
        <div className="skeleton-shimmer h-11 w-44 rounded-2xl" />
      </div>
    </div>
  );
}
