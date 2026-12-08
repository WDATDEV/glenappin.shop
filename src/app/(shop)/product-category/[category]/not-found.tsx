import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";

export default function CategoryNotFound() {
  return (
    <Container className="py-16">
      <h1 className="font-serif text-heading-1">Category not found</h1>
      <p className="mt-4 text-body-l text-neutral-500">This category is not in the CRM catalogue.</p>
      <Link href="/shop" className="mt-8 inline-flex min-h-11 items-center">
        Back to the shop
      </Link>
    </Container>
  );
}
