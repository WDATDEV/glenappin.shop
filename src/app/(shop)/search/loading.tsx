import { Pulse, ProductGridSkeleton } from "@/components/shop/Skeleton";
import { Container } from "@/components/ui/Container";

export default function SearchLoading() {
  return (
    <Container className="py-10 md:py-16">
      <div aria-busy="true" aria-label="Loading search">
      <Pulse className="h-14 w-40" />
      <Pulse className="mt-8 h-4 w-32" />
      <div className="mt-2 flex max-w-xl gap-2">
        <Pulse className="h-11 flex-1" />
        <Pulse className="h-11 w-28" />
      </div>
      <ProductGridSkeleton count={8} label="Loading results" />
      </div>
    </Container>
  );
}
