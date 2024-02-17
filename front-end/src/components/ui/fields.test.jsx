import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { z } from "zod";
import useZodForm from "../../hooks/useZodForm";
import { file } from "../../forms/rules";
import FileField from "./FileField";
import SelectField from "./SelectField";
import TextField from "./TextField";

const schema = z.object({
  teacher: z.number({ invalid_type_error: "Choose the editor" }),
  semester: z.string().min(1, "Choose the semester"),
  file: file({ label: "Statement", accept: ".pdf" }),
});

const Form = ({ onSubmit }) => {
  const { control, register, handleSubmit, formState } = useZodForm(schema, {
    defaultValues: { teacher: null, semester: "" },
  });
  const { errors } = formState;
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <SelectField
        control={control}
        name="teacher"
        label="Editor"
        placeholder="Choose the editor"
        options={[
          { value: 2, label: "Demo Teacher" },
          { value: 3, label: "Second Teacher" },
        ]}
      />
      <TextField
        label="Semester"
        select
        hint="S1 or S2"
        error={errors.semester?.message}
        {...register("semester")}
      >
        <option value="">-</option>
        <option value="S1">S1</option>
      </TextField>
      <FileField
        label="Statement"
        hint="A PDF"
        error={errors.file?.message}
        {...register("file")}
      />
      <button type="submit">Save</button>
    </form>
  );
};

describe("form fields", () => {
  it("show their errors, linked to the field", async () => {
    const user = userEvent.setup();
    render(<Form onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Save" }));

    const menu = screen.getByRole("button", { name: /Editor/ });
    expect(await screen.findByText("Choose the editor", { selector: "p" })).toBeInTheDocument();
    expect(menu).toHaveAccessibleDescription("Choose the editor");
    expect(screen.getByLabelText("Semester")).toHaveAccessibleDescription(
      "S1 or S2 Choose the semester"
    );
    expect(screen.getByLabelText("Statement")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Statement")).toHaveAccessibleDescription(
      "A PDF Statement is required"
    );
  });

  it("give the form their values", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<Form onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: /Editor/ }));
    await user.click(screen.getByRole("option", { name: "Second Teacher" }));
    expect(screen.getByRole("button", { name: /Editor/ })).toHaveTextContent("Second Teacher");
    await user.selectOptions(screen.getByLabelText("Semester"), "S1");
    const pdf = new File(["%PDF"], "statement.pdf", { type: "application/pdf" });
    await user.upload(screen.getByLabelText("Statement"), pdf);
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith(
      { teacher: 3, semester: "S1", file: pdf },
      expect.anything()
    );
  });
});
