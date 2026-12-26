import { getPortfolioChromeContent } from "@/lib/cms";

export const revalidate = 3600;

export async function GET() {
  const { profile } = await getPortfolioChromeContent();
  const lines = [
    `Owner: ${profile.name}`,
    `Work: ${profile.mainTitle}, ${profile.location}`,
    `Availability: ${profile.availability}`,
    "Technology: Next.js, TypeScript, Firebase, Vercel",
    ...(profile.linkedIn ? [`LinkedIn: ${profile.linkedIn}`] : []),
    ...(profile.github ? [`GitHub: ${profile.github}`] : []),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
