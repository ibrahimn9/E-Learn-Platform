import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

/**
 * React Hook Form with a Zod schema. A field is checked when it loses focus,
 * then again on every change once it has an error, and all of them on submit,
 * where the first invalid field gets the focus.
 *
 * @param {import("zod").ZodTypeAny} schema
 * @param {Parameters<typeof useForm>[0]} [options]  defaultValues etc.
 */
const useZodForm = (schema, options = {}) =>
  useForm({ resolver: zodResolver(schema), mode: "onTouched", ...options });

export default useZodForm;
