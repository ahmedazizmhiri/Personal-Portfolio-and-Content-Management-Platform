import { getPortfolioContent } from "@/lib/cms";
import { createLlmsText } from "@/lib/seo/discoverability";

export const revalidate = 3600;

export async function GET() {
  const text = createLlmsText(await getPortfolioContent(), { full: true });
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
