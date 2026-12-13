import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import ChatBox from "@/components/ChatBox";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: products } = await supabase.from("products").select("id, name, price_cents");

  return (
    <main>
      <h1>Loja Exemplo</h1>
      <ul>
        {products?.map((product) => (
          <li key={product.id}>
            <Link href={`/products/${product.id}`}>{product.name}</Link> {formatPrice(product.price_cents)}
          </li>
        ))}
      </ul>
      <ChatBox />
    </main>
  );
}
