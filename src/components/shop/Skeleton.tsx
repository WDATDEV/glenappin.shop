export function Pulse({ className }: { className: string }) {
  return <div className={`animate-pulse bg-neutral-100 ${className}`} />;
}

export function ProductGridSkeleton({ count, label }: { count: number; label: string }) {
  return (
    <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <Pulse className="aspect-square" />
          <Pulse className="mt-4 h-6 w-2/3" />
          <Pulse className="mt-2 h-4 w-1/3" />
          <Pulse className="mt-2 h-3 w-1/4" />
        </li>
      ))}
    </ul>
  );
}
