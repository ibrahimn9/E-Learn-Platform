import TextField from "./ui/TextField";
import SelectField from "./ui/SelectField";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/**
 * The fields of the add and edit module forms. The classes of a module are
 * only chosen when it is created (`classes` is left out when editing).
 */
const ModuleFormFields = ({ form, teachers, classes, semesterPlaceholder }) => {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const teacherOptions = teachers.map((teacher) => ({
    value: teacher.id,
    label: teacher.fullName,
  }));
  return (
    <>
      <TextField label="Name" error={errors.name?.message} {...register("name")} />
      <TextField
        label="Description"
        multiline
        rows={3}
        error={errors.description?.message}
        {...register("description")}
      />
      <TextField label="Semester" select error={errors.semester?.message} {...register("semester")}>
        <option value="">{semesterPlaceholder}</option>
        <option value="S1">S1</option>
        <option value="S2">S2</option>
      </TextField>
      {classes && (
        <SelectField
          control={control}
          name="classes"
          label="Classes"
          placeholder="Choose the classes"
          multiple
          options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
        />
      )}
      <SelectField
        control={control}
        name="editor"
        label="Editor"
        placeholder="Choose the editor"
        options={teacherOptions}
        searchPlaceholder="Search teacher"
      />
      <SelectField
        control={control}
        name="teachers"
        label="Teachers"
        placeholder="Choose the teachers"
        multiple
        options={teacherOptions}
        searchPlaceholder="Search teacher"
      />
    </>
  );
};

export default ModuleFormFields;
