"use client";

import {
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CaptchaWidget,
  type CaptchaController,
  type CaptchaSnapshot,
} from "@/components/security/captcha-widget";
import { pushAnalyticsEvent } from "@/lib/analytics/events";

type ContactFormState = {
  name: string;
  email: string;
  message: string;
  company: string;
};

const initialForm: ContactFormState = {
  name: "",
  email: "",
  message: "",
  company: "",
};

const initialCaptcha: CaptchaSnapshot = {
  token: null,
  ready: false,
  error: null,
  expired: false,
};

export const ContactForm = ({ recipient }: { recipient: string }) => {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [pending, setPending] = useState(false);
  const [captcha, setCaptcha] = useState<CaptchaSnapshot>(initialCaptcha);
  const captchaController = useRef<CaptchaController | null>(null);
  const submissionId = useRef("");
  const statusRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    if (statusKind === "error") statusRef.current?.focus();
  }, [statusKind, status]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setStatus("");
    setStatusKind("idle");

    if (!captcha.token) {
      setPending(false);
      setStatus(captcha.error ?? "Complete the human verification first.");
      setStatusKind("error");
      return;
    }

    try {
      submissionId.current ||= window.crypto.randomUUID();
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          captchaToken: captcha.token,
          submissionId: submissionId.current,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 202 && data.ok) {
        pushAnalyticsEvent({ event: "contact_submit_success", form_name: "portfolio_contact", contact_method: "api", cta_location: "contact_page" });
        setForm(initialForm);
        submissionId.current = "";
        setStatus(data.message ?? "Message received. Thank you.");
        setStatusKind("success");
        return;
      }

      pushAnalyticsEvent({
        event: "contact_submit_error",
        form_name: "portfolio_contact",
        error_type: "api_error",
      });
      setStatus(data.error ?? "Message could not be sent right now.");
      setStatusKind("error");
    } catch {
      pushAnalyticsEvent({
        event: "contact_submit_error",
        form_name: "portfolio_contact",
        error_type: "network_error",
      });
      setStatus(
        `The secure form is temporarily unavailable. Email ${recipient} directly if the problem continues.`,
      );
      setStatusKind("error");
    } finally {
      captchaController.current?.reset();
      setPending(false);
    }
  };

  return (
    <form
      data-clarity-mask="true"
      action="/api/contact"
      method="post"
      onSubmit={handleSubmit}
      className="form"
    >
      <label>
        Name
        <input
          required
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={(event) =>
            setForm((current) => ({ ...current, name: event.target.value }))
          }
          aria-describedby="contact-form-status"
        />
      </label>

      <label>
        Email
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          value={form.email}
          onChange={(event) =>
            setForm((current) => ({ ...current, email: event.target.value }))
          }
          aria-describedby="contact-form-status"
        />
      </label>

      <label hidden aria-hidden="true">
        Company
        <input
          name="company"
          tabIndex={-1}
          autoComplete="off"
          value={form.company}
          onChange={(event) =>
            setForm((current) => ({ ...current, company: event.target.value }))
          }
        />
      </label>

      <label>
        Message
        <textarea
          required
          name="message"
          value={form.message}
          onChange={(event) =>
            setForm((current) => ({ ...current, message: event.target.value }))
          }
          aria-describedby="contact-form-status"
          rows={5}
        />
      </label>

      <CaptchaWidget
        action="portfolio-contact"
        theme="light"
        onChange={setCaptcha}
        onControllerChange={(controller) => {
          captchaController.current = controller;
        }}
      />

      <button
        type="submit"
        className="button"
        disabled={pending || !captcha.token}
      >
        {pending ? "Sending…" : "Send message"}
      </button>

      <p
        ref={statusRef}
        id="contact-form-status"
        className="form-status"
        data-kind={statusKind}
        role={statusKind === "error" ? "alert" : "status"}
        tabIndex={statusKind === "error" ? -1 : undefined}
      >
        {status}
      </p>
    </form>
  );
};
