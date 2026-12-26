import { describe, expect, it } from "vitest";

import { fieldName, readableDates, readablePeriod } from "@/lib/text";

describe("dates in words", () => {
  it("writes a period with full months, and the year once", () => {
    expect(readablePeriod("Apr 2025 - Sep 2025")).toBe(
      "April to September 2025",
    );
    expect(readablePeriod("Oct 2026 - Present")).toBe("Since October 2026");
    expect(readablePeriod("Summer 2023")).toBe("Summer 2023");
  });

  it("reads a period from two fields, of which one can be missing", () => {
    expect(readableDates("Oct 2025", "Jun 2027")).toBe(
      "October 2025 to June 2027",
    );
    expect(readableDates("2022", "2025")).toBe("2022 to 2025");
    expect(readableDates("", "June 2025")).toBe("June 2025");
    expect(readableDates("Jan 2022", "")).toBe("Jan 2022");
    expect(readableDates("", "")).toBe("");
  });
});

describe("names of fields", () => {
  it("are readable without a form", () => {
    expect(fieldName("link_url")).toBe("Link url");
    expect(fieldName("title")).toBe("Title");
  });
});
