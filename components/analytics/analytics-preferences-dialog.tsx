"use client";

import { useEffect, useId, useRef } from "react";

import type { AnalyticsConsentValue } from "@/lib/analytics/consent";

type AnalyticsPreferencesDialogProps = {
  consent: AnalyticsConsentValue;
  onAccept: () => void;
  onClose: () => void;
  onReject: () => void;
};

const choices: Record<AnalyticsConsentValue, string> = {
  granted: "Your choice now: visits are measured.",
  denied: "Your choice now: visits are not measured.",
  unknown: "You have not chosen yet, so nothing is measured.",
};

const FOCUSABLE_ELEMENTS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const focusPreferencesTrigger = () => {
  const triggers = document.querySelectorAll<HTMLElement>(
    "[data-analytics-preferences-trigger]",
  );
  for (const trigger of triggers) {
    if (trigger.isConnected && trigger.getClientRects().length > 0) {
      trigger.focus();
      return;
    }
  }
};

export const AnalyticsPreferencesDialog = ({
  consent,
  onAccept,
  onClose,
  onReject,
}: AnalyticsPreferencesDialogProps) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      const focusable = dialog?.querySelectorAll<HTMLElement>(
        FOCUSABLE_ELEMENTS,
      );
      if (!dialog || !focusable?.length) {
        event.preventDefault();
        dialog?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;
      if (!dialog.contains(activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      if (previousFocus?.isConnected) previousFocus.focus();
      else focusPreferencesTrigger();
    };
  }, [onClose]);

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="dialog"
      >
        <h2 id={titleId}>Analytics preferences</h2>
        <p id={descriptionId}>
          If you agree, Google Analytics, Microsoft Clarity and Vercel measure
          this visit. Nothing is used for advertising.
        </p>
        <p role="status">{choices[consent]}</p>
        <div className="notice-actions">
          <button type="button" onClick={onAccept} className="button">
            Accept
          </button>
          <button type="button" onClick={onReject} className="button">
            Reject
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="link"
          >
            Cancel
          </button>
        </div>
      </section>
    </div>
  );
};
