import { Pulse } from "@/components/shop/Skeleton";
import { Container } from "@/components/ui/Container";

export default function ProductLoading() {
  return (
    <Container className="py-10 md:py-16">
      <div aria-busy="true" aria-label="Loading product">
      <div className="grid items-start gap-10 md:grid-cols-2">
        <Pulse className="aspect-square" />
        <div>
          <Pulse className="h-4 w-56" />
          <Pulse className="mt-6 h-14 w-3/4" />
          <Pulse className="mt-4 h-7 w-24" />
          <Pulse className="mt-2 h-4 w-20" />
          <Pulse className="mt-8 h-4 w-16" />
          <div className="mt-3 flex gap-2">
            <Pulse className="h-11 w-16" />
            <Pulse className="h-11 w-16" />
          </div>
          <Pulse className="mt-8 h-11 w-40" />
          <Pulse className="mt-10 h-24 max-w-xl" />
        </div>
      </div>
      </div>
    </Container>
  );
}
