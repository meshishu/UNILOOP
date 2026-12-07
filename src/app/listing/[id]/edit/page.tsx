import { notFound, redirect } from "next/navigation";
import ListingForm from "@/components/ListingForm";
import { getCategories, getProduct, getUniversities, requireUser } from "@/lib/server-api";

export default async function EditListingPage({ params }: { params: { id: string } }) {
  const me = await requireUser();
  const product = await getProduct(params.id);
  if (!product) notFound();
  if (product.sellerId !== me.id) redirect(`/product/${product.id}`);
  const [categories, universities] = await Promise.all([getCategories(), getUniversities()]);
  return <ListingForm categories={categories} universities={universities} initial={product} />;
}
