import { useTranslation } from "react-i18next";
import TextField from "./ui/TextField";
import SelectField from "./ui/SelectField";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/**
 * The fields of the add and edit module forms. The classes of a module are
 * only chosen when it is created (`classes` is left out when editing).
 */
const ModuleFormFields = ({ form, teachers, classes, semesterPlaceholder }) => {
  const { t } = useTranslation();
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
      <TextField label={t("Name")} error={errors.name?.message} {...register("name")} />
      <TextField
        label={t("Description")}
        multiline
        rows={3}
        error={errors.description?.message}
        {...register("description")}
      />
      <TextField
        label={t("Semester")}
        select
        error={errors.semester?.message}
        {...register("semester")}
      >
        <option value="">{semesterPlaceholder}</option>
        <option value="S1">S1</option>
        <option value="S2">S2</option>
      </TextField>
      {classes && (
        <SelectField
          control={control}
          name="classes"
          label={t("Classes")}
          placeholder={t("Choose the classes")}
          multiple
          options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
        />
      )}
      <SelectField
        control={control}
        name="editor"
        label={t("Editor")}
        placeholder={t("Choose the editor")}
        options={teacherOptions}
        searchPlaceholder={t("Search teacher")}
      />
      <SelectField
        control={control}
        name="teachers"
        label={t("Teachers")}
        placeholder={t("Choose the teachers")}
        multiple
        options={teacherOptions}
        searchPlaceholder={t("Search teacher")}
      />
    </>
  );
};

export default ModuleFormFields;
