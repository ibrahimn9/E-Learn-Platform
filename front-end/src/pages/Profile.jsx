import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useStateContext } from "../context/StateContext";
import useCurrentUser from "../hooks/useCurrentUser";
import useZodForm from "../hooks/useZodForm";
import authService from "../services/auth";
import {
  AVATAR_ACCEPT,
  AVATAR_MAX_MB,
  avatarSchema,
  changePasswordSchema,
  profileSchema,
} from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifyError, notifySuccess } from "../utils/notify";
import { sessionFrom } from "../utils/user";
import Avatar from "../components/ui/Avatar";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import FileField from "../components/ui/FileField";
import TextField from "../components/ui/TextField";
import { NOTIFIED_ROLES } from "../components/layout/navigation";
import useTheme from "../hooks/useTheme";

const Section = ({ title, description, children }) => (
  <section className="rounded-md bg-surface p-6 shadow-sm">
    <h2 className="text-lg font-medium text-primary">{title}</h2>
    {description && <p className="mb-4 text-sm text-gray">{description}</p>}
    {children}
  </section>
);

/** The profile picture: upload a new one or go back to the initials. */
const PictureForm = ({ user, onSaved }) => {
  const { t } = useTranslation();
  const [removing, setRemoving] = useState(false);
  const form = useZodForm(avatarSchema, { defaultValues: { avatar: undefined } });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const upload = handleSubmit(async ({ avatar }) => {
    const formData = new FormData();
    formData.append("avatar", avatar);
    try {
      const response = await authService.uploadAvatar(formData);
      onSaved(response);
      reset();
      notifySuccess(response.data.message, "Profile picture updated");
    } catch (error) {
      showServerErrors(error, form, {}, "The picture could not be saved.");
    }
  });

  const remove = async () => {
    setRemoving(true);
    try {
      const response = await authService.deleteAvatar();
      onSaved(response);
      notifySuccess(response.data.message, "Profile picture removed");
    } catch (error) {
      notifyError(error, "The picture could not be removed.");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Section
      title={t("Profile picture")}
      description={t("Shown beside your name across the platform.")}
    >
      <div className="flex flex-wrap items-start gap-6">
        <Avatar user={user} size="lg" />
        <form onSubmit={upload} noValidate className="min-w-[240px] flex-1">
          <Alert>{errors.root?.server?.message}</Alert>
          <FileField
            label={t("New picture")}
            accept={AVATAR_ACCEPT}
            hint={t("PNG, JPEG or WebP, up to {{max}} MB.", { max: AVATAR_MAX_MB })}
            error={errors.avatar?.message}
            {...register("avatar")}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("Uploading...") : t("Upload")}
            </Button>
            {user?.avatar && (
              <Button variant="ghost" onClick={remove} disabled={removing}>
                {removing ? t("Removing...") : t("Use my initials")}
              </Button>
            )}
          </div>
        </form>
      </div>
    </Section>
  );
};

const NameForm = ({ user, onSaved }) => {
  const { t } = useTranslation();
  const form = useZodForm(profileSchema, { defaultValues: { fullName: user?.fullName ?? "" } });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await authService.updateMe(values);
      onSaved(response);
      form.reset({ fullName: response.data.data.user.fullName });
      notifySuccess(response.data.message, "Profile updated");
    } catch (error) {
      showServerErrors(error, form, {}, "Your name could not be saved.");
    }
  });

  return (
    <Section
      title={t("Name")}
      description={t("Your email address, {{email}}, is changed by an administrator.", {
        email: user?.email,
      })}
    >
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label={t("Full name")}
          autoComplete="name"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? t("Saving...") : t("Save")}
        </Button>
      </form>
    </Section>
  );
};

const PasswordForm = ({ onSaved }) => {
  const { t } = useTranslation();
  const form = useZodForm(changePasswordSchema, {
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      const response = await authService.changePassword({ currentPassword, newPassword });
      onSaved(response);
      reset();
      notifySuccess(response.data.message, "Password changed");
    } catch (error) {
      showServerErrors(error, form, {}, "Your password could not be changed.");
    }
  });

  return (
    <Section
      title={t("Password")}
      description={t("Changing it signs you out everywhere else: other browsers and devices.")}
    >
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label={t("Current password")}
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register("currentPassword")}
        />
        <TextField
          label={t("New password")}
          type="password"
          autoComplete="new-password"
          hint={t("At least {{count}} characters, with a letter and a digit.", { count: 10 })}
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <TextField
          label={t("Confirm the new password")}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t("Changing...") : t("Change password")}
        </Button>
      </form>
    </Section>
  );
};

/** Whether notifications are also sent by email; saved as soon as it changes. */
const EmailSettings = ({ user, onSaved }) => {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const enabled = Boolean(user?.emailNotifications ?? 1);

  const toggle = async (event) => {
    const emailNotifications = event.target.checked;
    setSaving(true);
    try {
      const response = await authService.updateMe({ emailNotifications });
      onSaved(response);
      notifySuccess(
        emailNotifications ? "Notification emails turned on" : "Notification emails turned off"
      );
    } catch (error) {
      notifyError(error, "The setting could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      title={t("Notifications")}
      description={t("New quizzes, assignments and grades always appear under the bell.")}
    >
      <label className="flex items-start gap-3 text-primary">
        <input
          type="checkbox"
          checked={enabled}
          onChange={toggle}
          disabled={saving}
          className="mt-1 h-4 w-4 accent-blueState"
        />
        <span>
          {t("Also send them to {{email}}", { email: user?.email })}
          <span className="block text-sm text-gray">{t("One email for each notification.")}</span>
        </span>
      </label>
    </Section>
  );
};

const APPEARANCES = [
  { value: "system", label: "Same as the device", hint: "Light or dark, as the system is set" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Light, dark or the device's choice; kept in this browser. */
const AppearanceSettings = () => {
  const { t } = useTranslation();
  const { preference, setPreference } = useTheme();
  return (
    <Section title={t("Appearance")} description={t("Saved in this browser.")}>
      <fieldset>
        <legend className="sr-only">{t("Theme")}</legend>
        <div className="space-y-2">
          {APPEARANCES.map((option) => (
            <label key={option.value} className="flex items-start gap-3 text-primary">
              <input
                type="radio"
                name="theme"
                value={option.value}
                checked={preference === option.value}
                onChange={() => setPreference(option.value)}
                className="mt-1 h-4 w-4 accent-blueState"
              />
              <span>
                {t(option.label)}
                {option.hint && <span className="block text-sm text-gray">{t(option.hint)}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </Section>
  );
};

/** Any role: their picture, name and password; students also their notification emails. */
const Profile = () => {
  const { t } = useTranslation();
  const { user, role } = useCurrentUser();
  const { setUserData } = useStateContext();
  // the API answers with the updated account: it becomes the session's
  const onSaved = (response) => setUserData(sessionFrom(response));

  return (
    <div className="max-w-3xl space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-bold text-primary">{t("My profile")}</h1>
        <p className="text-gray capitalize">{t(role)}</p>
      </div>
      <PictureForm user={user} onSaved={onSaved} />
      <NameForm user={user} onSaved={onSaved} />
      <PasswordForm onSaved={onSaved} />
      {NOTIFIED_ROLES.includes(role) && <EmailSettings user={user} onSaved={onSaved} />}
      <AppearanceSettings />
    </div>
  );
};

export default Profile;
