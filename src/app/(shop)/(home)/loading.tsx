import { Pulse, ProductGridSkeleton } from "@/components/shop/Skeleton";
import { Container } from "@/components/ui/Container";

export default function HomeLoading() {
  return (
    <div aria-busy="true" aria-label="Loading the shop">
      <section className="relative flex min-h-[70vh] items-end bg-neutral-100">
        <Container className="relative z-10 py-16 md:py-24">
          <Pulse className="h-4 w-32" />
          <Pulse className="mt-4 h-16 max-w-3xl" />
          <Pulse className="mt-4 h-6 max-w-xl" />
          <Pulse className="mt-8 h-11 w-48" />
        </Container>
      </section>
      <section className="py-16 md:py-24">
        <Container>
          <Pulse className="h-10 w-40" />
          <ProductGridSkeleton count={4} label="Loading featured pieces" />
        </Container>
      </section>
      <section className="bg-neutral-0 py-16 md:py-24">
        <Container>
          <Pulse className="h-10 w-64" />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <li key={index}>
                <Pulse className="min-h-56" />
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <section className="border-y border-neutral-200">
        <Container>
          <ul className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <li key={index} className="flex items-center gap-4">
                <Pulse className="h-8 w-8 shrink-0" />
                <Pulse className="h-4 w-32" />
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <section className="py-16 md:py-24">
        <Container className="grid items-center gap-10 md:grid-cols-2">
          <Pulse className="min-h-80" />
          <div>
            <Pulse className="h-10 w-48" />
            <Pulse className="mt-4 h-6 max-w-xl" />
            <Pulse className="mt-2 h-6 max-w-lg" />
          </div>
        </Container>
      </section>
    </div>
  );
}
