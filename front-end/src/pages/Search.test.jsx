import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { api } from "../test/fakeHttp";
import { renderWithProviders } from "../test/render";
import TopSearch from "../components/layout/TopSearch";
import Search from "./Search";

vi.mock("../services/http", () => import("../test/fakeHttp"));
const current = vi.hoisted(() => ({ role: "student" }));
vi.mock("../hooks/useCurrentUser", () => ({
  default: () => ({ user: { id: 5 }, role: current.role }),
}));

beforeEach(() => {
  api.reset();
  current.role = "student";
});

const none = { items: [], more: false };
const results = {
  query: "normal",
  modules: {
    items: [{ id: 4, name: "Databases", semester: "S1", description: "SQL" }],
    more: false,
  },
  documents: {
    items: [
      {
        id: 8,
        title: "Third normal form",
        type: "Cours",
        chapterTitle: "Normal forms",
        moduleId: 4,
        moduleName: "Databases",
      },
    ],
    more: true,
  },
  videos: {
    items: [
      {
        id: 9,
        title: "Normalisation",
        moduleId: 4,
        moduleName: "Databases",
        durationSeconds: 754,
        status: "ready",
      },
    ],
    more: false,
  },
};

const open = (url) => renderWithProviders(<Search />, { url, path: "/:role/:id/search" });

describe("Search page", () => {
  it("groups the results and links each one to its page", async () => {
    api.on("GET", "/search?q=normal", { data: results });
    open("/student/5/search?q=normal");

    const documents = await screen.findByRole("region", { name: /Documents/ });
    expect(within(documents).getByRole("heading")).toHaveTextContent("Documents (1+)");
    expect(within(documents).getByRole("link", { name: /Third normal form/ })).toHaveAttribute(
      "href",
      "/student/5/modules/4"
    );
    expect(within(documents).getByText(/add words to narrow the search/)).toBeInTheDocument();
    const videos = screen.getByRole("region", { name: /Videos/ });
    expect(within(videos).getByRole("link")).toHaveAttribute("href", "/student/5/modules/4/moocs");
    expect(within(videos).getByRole("link")).toHaveTextContent("Databases · 12:34");
    expect(screen.getByRole("searchbox", { name: /Search modules/ })).toHaveValue("normal");
  });

  it("names the kind of each document", async () => {
    const lecture = { ...results.documents.items[0], id: 9, title: "BCNF", type: "COUR" };
    const documents = { items: [lecture, results.documents.items[0]], more: false };
    api.on("GET", "/search?q=normal", { data: { ...results, documents } });
    open("/student/5/search?q=normal");

    const region = await screen.findByRole("region", { name: /Documents/ });
    expect(within(region).getByRole("link", { name: /BCNF/ })).toHaveTextContent(
      "Databases · Normal forms · Lecture"
    );
    // a type from before the list is shown as it was written
    expect(within(region).getByRole("link", { name: /Third normal form/ })).toHaveTextContent(
      "Databases · Normal forms · Cours"
    );
  });

  it("sends teachers to their management pages", async () => {
    current.role = "teacher";
    api.on("GET", "/search?q=normal", { data: results });
    open("/teacher/5/search?q=normal");
    expect(await screen.findByRole("link", { name: /Normalisation/ })).toHaveAttribute(
      "href",
      "/teacher/5/mooc-management"
    );
    expect(screen.getByRole("link", { name: /Third normal form/ })).toHaveAttribute(
      "href",
      "/teacher/5/course-management"
    );
  });

  it("says when nothing matches, and waits for 2 characters", async () => {
    api.on("GET", "/search?q=zzz", {
      data: { query: "zzz", modules: none, documents: none, videos: none },
    });
    const { user } = open("/student/5/search?q=zzz");
    expect(await screen.findByText("Nothing matches “zzz”.")).toBeInTheDocument();

    const box = screen.getByRole("searchbox", { name: /Search modules/ });
    await user.clear(box);
    await user.type(box, "a{Enter}");
    expect(screen.getByTestId("location")).toHaveTextContent("/student/5/search?q=a");
    expect(screen.getByText("Type at least 2 characters.")).toBeInTheDocument();
    expect(api.calls.filter(([, url]) => url === "/search?q=a")).toEqual([]);
  });
});

describe("TopSearch", () => {
  it("opens the search page of the area", async () => {
    const { user } = renderWithProviders(<TopSearch role="teacher" userId={3} />);
    const form = screen.getByRole("search");
    await user.type(within(form).getByRole("searchbox", { name: "Search" }), "uml diagrams{Enter}");
    expect(screen.getByTestId("location")).toHaveTextContent("/teacher/3/search?q=uml%20diagrams");
  });
});
