import { createSocialImage, socialImageSize } from "@/lib/seo/social-image";

export const alt =
  "Ahmed Aziz Mhiri, Digital Transformation for Travel & Tourism";
export const size = socialImageSize;
export const contentType = "image/png";

export default function Image() {
  return createSocialImage({
    scene: "hotel",
    title: "Digital transformation for travel and tourism",
    detail: "Hotels, travel agencies, data and automation",
  });
}
