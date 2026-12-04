import { Pulse, ProductGridSkeleton } from "@/components/shop/Skeleton";
import { Container } from "@/components/ui/Container";

export default function CategoryLoading() {
  return (
    <Container className="py-10 md:py-16">
      <div aria-busy="true" aria-label="Loading category">
      <Pulse className="h-4 w-48" />
      <div className="mt-8 grid items-end gap-8 md:grid-cols-2">
        <div>
          <Pulse className="h-14 w-2/3" />
          <Pulse className="mt-4 h-6 max-w-xl" />
        </div>
        <Pulse className="min-h-56" />
      </div>
      <div className="mt-8 flex gap-4">
        <Pulse className="h-11 w-40" />
        <Pulse className="h-11 w-24" />
      </div>
      <ProductGridSkeleton count={8} label="Loading pieces" />
      </div>
    </Container>
  );
}
