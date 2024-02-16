import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "../../test/render";
import TabLinks from "./TabLinks";

const tabs = [
  { label: "Course", to: "/student/5/modules/4" },
  { label: "Quiz", to: "/student/5/modules/4/quiz" },
  { label: "Assignments", to: "/student/5/modules/4/assignments" },
];

describe("TabLinks", () => {
  it("marks only the tab of the current URL", () => {
    renderWithProviders(<TabLinks tabs={tabs} label="Module sections" />, {
      url: "/student/5/modules/4/quiz",
    });
    expect(screen.getByRole("navigation", { name: "Module sections" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Quiz" })).toHaveAttribute("aria-current", "page");
    // the first tab's URL is a prefix of the others: it must not stay active
    expect(screen.getByRole("link", { name: "Course" })).not.toHaveAttribute("aria-current");
  });

  it("changes the URL when another tab is chosen", async () => {
    const { user } = renderWithProviders(<TabLinks tabs={tabs} label="Module sections" />, {
      url: "/student/5/modules/4",
    });
    await user.click(screen.getByRole("link", { name: "Assignments" }));

    expect(screen.getByTestId("location")).toHaveTextContent("/student/5/modules/4/assignments");
    expect(screen.getByRole("link", { name: "Assignments" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });
});
