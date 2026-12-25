import { TrackedLink } from "@/components/analytics/tracked-link";
import type { ResumeContent } from "@/lib/cms-types";
import {
  isPublicResume,
  resolvePublicResumeVariant,
} from "@/lib/resume-policy";

const formats = [
  ["pdf", "PDF"],
  ["docx", "Word"],
] as const;

/** CV downloads: one line per language, one button per format. */
export function ResumeDownloads({ resumes }: { resumes: ResumeContent[] }) {
  const visible = resumes
    .filter(isPublicResume)
    .sort((left, right) => left.sortOrder - right.sortOrder);
  if (visible.length === 0) return null;

  return (
    <section id="resume" className="downloads" aria-label="Downloads">
      <dl>
        {visible.map((resume) => {
          const variant = resolvePublicResumeVariant(resume);
          if (!variant) return null;
          return (
            <div key={resume.title}>
              <dt>{resume.title}</dt>
              <dd className="actions">
                {formats.map(([format, label]) => {
                  const href =
                    format === "pdf" ? resume.pdfPath : resume.docxPath;
                  return href ? (
                    <TrackedLink
                      key={format}
                      href={href}
                      download
                      className="button"
                      analyticsEvent={{
                        event: "resume_download",
                        cv_variant: variant,
                        file_format: format,
                        cta_location: "resume_page",
                      }}
                    >
                      Download {label}
                      <span className="sr-only">, {resume.title}</span>
                    </TrackedLink>
                  ) : null;
                })}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
