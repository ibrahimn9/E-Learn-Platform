import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SelectMenu from "./SelectMenu";

const cohorts = [
  { value: 1, label: "1CS" },
  { value: 2, label: "2CS" },
  { value: 3, label: "3CS" },
];

/** SelectMenu keeps no value of its own: the test holds it, like a page would. */
const Controlled = ({ multiple = false, initial, onChange = () => {}, ...props }) => {
  const [value, setValue] = useState(initial ?? (multiple ? [] : null));
  return (
    <SelectMenu
      label="Class"
      options={cohorts}
      value={value}
      multiple={multiple}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      {...props}
    />
  );
};

const setup = (props) => {
  const user = userEvent.setup();
  render(<Controlled {...props} />);
  return { user, trigger: screen.getByRole("button", { name: /class|cs/i }) };
};

describe("SelectMenu", () => {
  it("opens a listbox and focuses its first option", async () => {
    const { user, trigger } = setup();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox", { name: "Class" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "1CS" })).toHaveFocus();
  });

  it("is used with the keyboard: arrows move, Enter picks, focus returns to the button", async () => {
    const onChange = vi.fn();
    const { user, trigger } = setup({ onChange });
    trigger.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}");
    expect(screen.getByRole("option", { name: "2CS" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("option", { name: "3CS" })).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent("3CS");
  });

  it("clears a single value when it is picked again", async () => {
    const onChange = vi.fn();
    const { user, trigger } = setup({ initial: 2, onChange });
    await user.click(trigger);
    expect(screen.getByRole("option", { name: "2CS" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "2CS" })).toHaveFocus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("stays open to pick several values and counts them", async () => {
    const { user, trigger } = setup({ multiple: true });
    await user.click(trigger);
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    await user.click(screen.getByRole("option", { name: "1CS" }));
    await user.click(screen.getByRole("option", { name: "3CS" }));

    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(trigger).toHaveTextContent("Class2");
  });

  it("closes on Escape without letting the key reach a dialog around it", async () => {
    const onDialogKey = vi.fn();
    const user = userEvent.setup();
    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- stands in for a dialog's Escape handler
      <div onKeyDown={(event) => onDialogKey(event.key)}>
        <Controlled />
      </div>
    );
    await user.click(screen.getByRole("button", { name: "Class" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Class" })).toHaveFocus();
    expect(onDialogKey).not.toHaveBeenCalledWith("Escape");
  });

  it("filters a long list from its search box", async () => {
    const { user, trigger } = setup({ searchPlaceholder: "Search a class" });
    await user.click(trigger);
    const search = screen.getByRole("searchbox", { name: "Search a class" });
    expect(search).toHaveFocus();
    await user.type(search, "2");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["2CS"]);
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: "2CS" })).toHaveFocus();

    await user.clear(search);
    await user.type(search, "master");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByText("No match")).toBeInTheDocument();
  });
});
