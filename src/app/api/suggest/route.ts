import { NextResponse } from "next/server";
import { getCategoryById, suggest } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const items = suggest(q).map((p) => ({
    slug: p.slug,
    title: p.title,
    sku: p.sku,
    price: p.price,
    category: getCategoryById(p.categoryId)?.title ?? "",
  }));
  return NextResponse.json({ items });
}
