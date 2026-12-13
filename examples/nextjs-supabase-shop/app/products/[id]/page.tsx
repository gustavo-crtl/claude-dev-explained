import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";

// Product page with customer reviews. Reviews allow bold and italic text.
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase.from("products").select("*").eq("id", id).single();
  if (!product) notFound();

  const { data: reviews } = await supabase
    .from("reviews")
    .select("id, author_name, body_html")
    .eq("product_id", id);

  return (
    <main>
      <h1>{product.name}</h1>
      <p>{formatPrice(product.price_cents)}</p>
      <section>
        {reviews?.map((review) => (
          <article key={review.id}>
            <strong>{review.author_name}</strong>
            <div dangerouslySetInnerHTML={{ __html: review.body_html }} />
          </article>
        ))}
      </section>
    </main>
  );
}
