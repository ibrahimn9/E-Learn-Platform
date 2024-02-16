import { RiPlayList2Fill } from "react-icons/ri";
import { FaYoutube, FaLink } from "react-icons/fa";
import { BiSolidUserRectangle } from "react-icons/bi";

/** The kinds of external resource a teacher can share, as the API stores them. */
export const RESOURCE_TYPES = [
  { value: "ytVd", label: "YouTube video", Icon: FaYoutube },
  { value: "ytPl", label: "YouTube playlist", Icon: RiPlayList2Fill },
  { value: "ytCh", label: "YouTube channel", Icon: BiSolidUserRectangle },
  { value: "ot", label: "Other link", Icon: FaLink },
];

export const resourceType = (value) =>
  RESOURCE_TYPES.find((type) => type.value === value) ?? RESOURCE_TYPES[RESOURCE_TYPES.length - 1];
