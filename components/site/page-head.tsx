import type { PropsWithChildren } from "react";

import type { SceneId } from "@/components/flight/route";
import { Scene } from "@/components/flight/scene";
import { Still } from "@/components/flight/still";
import { isLongName, Name } from "@/components/site/name";

/** Top of an inner page: its title beside one of the worlds. */
export function PageHead({
  title,
  detail,
  lead,
  scene,
  children,
}: PropsWithChildren<{
  title: string;
  detail?: string;
  lead?: string;
  scene: SceneId;
}>) {
  return (
    <Scene id={scene} className="head">
      <Still scene={scene} described priority />
      <div className="words">
        <h1 data-long={isLongName(title)}>
          <Name>{title}</Name>
          {detail ? (
            <small>
              <Name>{detail}</Name>
            </small>
          ) : null}
        </h1>
        {lead ? <p className="lead">{lead}</p> : null}
        {children}
      </div>
    </Scene>
  );
}
