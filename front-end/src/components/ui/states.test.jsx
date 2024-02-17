import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorBoundary from "./ErrorBoundary";
import FilterBar from "./FilterBar";
import Pagination from "./Pagination";
import QueryState, { EmptyState, TableStatus } from "./QueryState";

const query = (state) => ({ isPending: false, isError: false, refetch: vi.fn(), ...state });

describe("QueryState", () => {
  const renderState = (state, props = {}) =>
    render(
      <QueryState
        query={state}
        skeleton={<p>Loading...</p>}
        empty={<EmptyState title="No module yet" hint="Ask the administrator" />}
        {...props}
      >
        {(data) => <p>{data.length} modules</p>}
      </QueryState>
    );

  it("shows the skeleton while loading", () => {
    renderState(query({ isPending: true }));
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows the error with a retry button", async () => {
    const failed = query({ isError: true, error: { response: { data: { message: "Down" } } } });
    renderState(failed);
    expect(screen.getByRole("alert")).toHaveTextContent("Down");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(failed.refetch).toHaveBeenCalled();
  });

  it("shows the empty state, then the data", () => {
    const { unmount } = renderState(query({ data: [] }));
    expect(screen.getByText("No module yet")).toBeInTheDocument();
    expect(screen.getByText("Ask the administrator")).toBeInTheDocument();
    unmount();
    renderState(query({ data: [1, 2] }));
    expect(screen.getByText("2 modules")).toBeInTheDocument();
  });
});

describe("TableStatus", () => {
  const renderRows = (state, isEmpty = false) =>
    render(
      <table>
        <tbody>
          <TableStatus query={state} columns={4} isEmpty={isEmpty} emptyText="No student" />
        </tbody>
      </table>
    );

  it("fills the table body while loading, on error and when empty", () => {
    const { container, unmount } = renderRows(query({ isPending: true }));
    expect(container.querySelectorAll("tr").length).toBeGreaterThan(0);
    unmount();
    const { unmount: unmount2 } = renderRows(query({ isError: true, error: { request: {} } }));
    expect(screen.getByRole("alert")).toHaveTextContent("The server cannot be reached");
    unmount2();
    renderRows(query({ data: [] }), true);
    expect(screen.getByRole("cell", { name: "No student" })).toHaveAttribute("colspan", "4");
  });

  it("adds nothing when there are rows", () => {
    const { container } = renderRows(query({ data: [1] }), false);
    expect(container.querySelector("tbody")).toBeEmptyDOMElement();
  });
});

describe("Pagination", () => {
  it("is hidden for a single page", () => {
    const { container } = render(<Pagination page={1} pageCount={1} onPageChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("moves between pages and disables the ends", async () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination page={1} pageCount={3} onPageChange={onPageChange} />);
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    rerender(<Pagination page={3} pageCount={3} onPageChange={onPageChange} />);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
  });
});

describe("FilterBar", () => {
  it("holds the menus, a reset button and the search box", async () => {
    const onReset = vi.fn();
    render(
      <FilterBar onReset={onReset} search={<input aria-label="Search" />}>
        <button type="button">Class</button>
      </FilterBar>
    );
    expect(screen.getByRole("button", { name: "Class" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Search" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(onReset).toHaveBeenCalled();
  });
});

describe("ErrorBoundary", () => {
  const Broken = ({ fail }) => {
    if (fail) throw new Error("render failed");
    return <p>Page content</p>;
  };

  it("shows a recovery screen instead of a blank page, and clears it on navigation", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary resetKey="/a">
        <Broken fail />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("link", { name: "Go to the start page" })).toHaveAttribute("href", "/");

    rerender(
      <ErrorBoundary resetKey="/b">
        <Broken fail={false} />
      </ErrorBoundary>
    );
    expect(screen.getByText("Page content")).toBeInTheDocument();
  });
});
