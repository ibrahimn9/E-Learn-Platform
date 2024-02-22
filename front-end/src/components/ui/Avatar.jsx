import { fileUrl } from "../../services/http";
import { displayName, initials } from "../../utils/user";

const SIZES = { sm: "h-10 w-10 text-sm", lg: "h-24 w-24 text-2xl" };

/** The user's profile picture, or their initials when they have none. */
const Avatar = ({ user, size = "sm", className = "" }) => {
  const box = `${SIZES[size]} shrink-0 rounded-full ${className}`;
  if (user?.avatar) {
    return <img src={fileUrl(user.avatar)} alt="" className={`${box} object-cover bg-gray4`} />;
  }
  return (
    <span
      className={`${box} flex items-center justify-center bg-gray4 font-medium text-primary`}
      aria-hidden="true"
    >
      {initials(displayName(user))}
    </span>
  );
};

export default Avatar;
