import { useState } from "react";

import { decideOnDesignTexts, messageOf } from "./admin-api";
import { buttonClass, mainButtonClass } from "./admin-buttons";

/** Asks once whether the pages take over the short texts of the design. */
export function DesignTextsOffer() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (decision: "use" | "keep") => {
    setBusy(true);
    setStatus(
      decision === "use" ? "Changing the texts, please wait..." : "Saving...",
    );
    try {
      await decideOnDesignTexts(decision);
      setStatus("Done. The site shows it in a few seconds.");
      // Many entries have changed: the back office starts again with them.
      setTimeout(() => window.location.reload(), 1_500);
    } catch (error) {
      setStatus(messageOf(error));
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="design-texts"
      className="mt-5 rounded-lg border border-violet-300/30 bg-violet-400/10 p-4"
    >
      <h3 id="design-texts" className="font-semibold text-white">
        The new design has shorter texts
      </h3>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-200">
        Your pages still have the long texts from before. The short ones, which
        you saw in the preview, can replace them everywhere at once. Dates,
        links, pictures and files stay, and the long texts remain in the history
        of each entry.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={mainButtonClass}
          disabled={busy}
          onClick={() => void decide("use")}
        >
          Use the short texts
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={busy}
          onClick={() => void decide("keep")}
        >
          Keep my texts
        </button>
        <p className="text-sm text-cyan-100" aria-live="polite">
          {status}
        </p>
      </div>
    </section>
  );
}
