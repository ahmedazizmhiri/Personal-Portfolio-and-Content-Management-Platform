import { getPortfolioContent, getProjectBySlug } from "@/lib/cms";
import { sceneForProject } from "@/lib/scenes";
import { createSocialImage } from "@/lib/seo/social-image";
import { splitTitle } from "@/lib/text";

export const revalidate = 86400;

export async function generateStaticParams() {
  const { projects } = await getPortfolioContent();
  return projects.map(({ slug }) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return new Response("Not found", { status: 404 });

  const { profile } = await getPortfolioContent();
  const { name, detail } = splitTitle(project.title, profile.name);
  return createSocialImage({
    scene: sceneForProject(project),
    title: name,
    detail: detail || project.type || "",
  });
}
