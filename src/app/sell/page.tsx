import ListingForm from "@/components/ListingForm";
import { getCategories, getUniversities, requireUser } from "@/lib/server-api";

export default async function SellPage() {
  await requireUser();
  const [categories, universities] = await Promise.all([getCategories(), getUniversities()]);
  return <ListingForm categories={categories} universities={universities} />;
}
