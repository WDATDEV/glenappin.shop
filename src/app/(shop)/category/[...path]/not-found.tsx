import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";

export default function CategoryNotFound() {
  return (
    <Container className="py-24">
      <h1 className="font-serif text-heading-2">Category not found</h1>
      <p className="mt-4 max-w-xl text-body-l text-neutral-500">
        That category is not in the shop.
      </p>
      <Link href="/" className="mt-8 inline-flex min-h-11 items-center">
        Back to the shop
      </Link>
    </Container>
  );
}
