import { getPortfolioContent } from "@/lib/cms";
import { createLlmsText } from "@/lib/seo/discoverability";

export const revalidate = 3600;

export async function GET() {
  return new Response(createLlmsText(await getPortfolioContent()), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
