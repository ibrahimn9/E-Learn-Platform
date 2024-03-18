import { useTranslation } from "react-i18next";
import images from "../../constants/images";
import { fileUrl } from "../../services/http";
import MoocStatus from "../MoocStatus";
import Button from "../ui/Button";

const linkClass =
  "flex-1 flex justify-center items-center text-sm py-2 bg-blueState text-white rounded-md font-semibold";

/** A video of a module: thumbnail, processing status, and view / delete actions. */
const MoocCard = ({ mooc, canDelete, onDelete }) => {
  const { t } = useTranslation();
  const ready = mooc.status === "ready";
  return (
    <article className="p-4 bg-surface rounded-md shadow-md flex flex-col justify-between">
      <div className="relative">
        <img
          src={ready && mooc.thumbnail ? fileUrl(mooc.thumbnail) : images.mooc}
          className="w-full aspect-video object-cover rounded"
          alt=""
        />
        {ready && (
          <img
            src={images.playBtn}
            alt=""
            className="absolute left-1/2 top-1/2 translate-x-[-50%] translate-y-[-50%] pointer-events-none"
          />
        )}
        <div className="absolute end-2 bottom-2">
          <MoocStatus mooc={mooc} />
        </div>
      </div>
      <h2 className="pt-2 font-medium">{mooc.title}</h2>
      <p className="text-gray pb-4 text-sm">{mooc.description}</p>
      <div className="flex justify-between items-center gap-3">
        {ready ? (
          <a
            href={fileUrl(mooc.link)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkClass} hover:opacity-90`}
          >
            {t("View")}
          </a>
        ) : (
          <span
            aria-disabled="true"
            title={t("Available once the video is processed")}
            className={`${linkClass} opacity-40 cursor-not-allowed`}
          >
            {t("View")}
          </span>
        )}
        {canDelete && (
          <Button variant="danger" className="flex-1 text-sm" onClick={onDelete}>
            {t("Delete")}
          </Button>
        )}
      </div>
    </article>
  );
};

export default MoocCard;
