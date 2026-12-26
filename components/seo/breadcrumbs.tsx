import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/seo/schema";

/**
 * Tells search engines where a page sits. Nothing is shown: the header already
 * says where the visitor is.
 */
export function Breadcrumbs({
  path,
  name,
  parent,
}: {
  path: string;
  name: string;
  parent?: { name: string; href: string };
}) {
  return (
    <JsonLd
      data={breadcrumbSchema([
        { name: "Home", href: "/" },
        ...(parent ? [parent] : []),
        { name, href: path },
      ])}
    />
  );
}
