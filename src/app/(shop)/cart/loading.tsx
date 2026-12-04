import { Pulse } from "@/components/shop/Skeleton";
import { Container } from "@/components/ui/Container";

export default function CartLoading() {
  return (
    <Container className="py-10 md:py-16">
      <div aria-busy="true" aria-label="Loading your bag">
      <Pulse className="h-14 w-48" />
      <ul className="mt-10 flex max-w-3xl flex-col">
        {Array.from({ length: 2 }, (_, index) => (
          <li key={index} className="flex gap-4 border-b border-neutral-200 py-5">
            <Pulse className="h-20 w-20 shrink-0" />
            <div className="flex-1">
              <Pulse className="h-6 w-1/3" />
              <Pulse className="mt-2 h-4 w-24" />
              <Pulse className="mt-3 h-11 w-36" />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex max-w-3xl items-center justify-between">
        <Pulse className="h-6 w-24" />
        <Pulse className="h-6 w-20" />
      </div>
      <Pulse className="mt-6 h-11 w-full max-w-xs" />
      </div>
    </Container>
  );
}
