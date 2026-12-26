import Image from "next/image";

import { Paragraphs } from "@/components/site/page-sections";
import type { ProfileContent } from "@/lib/cms-types";

/** The portrait beside the introduction. */
export function AboutIntro({
  text,
  profile,
}: {
  text: string;
  profile: ProfileContent;
}) {
  return (
    <section className="intro">
      <Image
        src={profile.avatarPath || "/profile/avatar.png"}
        alt={`Portrait of ${profile.name}`}
        width={720}
        height={720}
        sizes="(min-width: 60rem) 26vw, 60vw"
      />
      <div>
        <Paragraphs text={text} />
      </div>
    </section>
  );
}
