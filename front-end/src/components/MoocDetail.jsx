import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router-dom";
import { FaCheckCircle } from "react-icons/fa";
import images from "../constants/images";
import { isSafeHttpUrl } from "../utils/safeUrl";
import { fileUrl } from "../services/http";
import MoocStatus from "./MoocStatus";
import ProgressBar from "./ui/ProgressBar";
import { useModuleProgress } from "../queries";
import useVideoProgress from "../hooks/useVideoProgress";

/** Uploaded videos are served by the API under /videos; anything else must be http(s). */
const videoSource = (link) => {
  if (typeof link === "string" && link.startsWith("/videos/")) return fileUrl(link);
  return isSafeHttpUrl(link) ? link : null;
};

const thumbnailSource = (thumbnail) =>
  typeof thumbnail === "string" && thumbnail.startsWith("/img/") ? fileUrl(thumbnail) : null;

/** The player of one video, resuming where the student stopped and saving their place. */
const VideoPlayer = ({ moduleId, mooc, saved, src }) => {
  const { t } = useTranslation();
  const handlers = useVideoProgress(moduleId, mooc, saved);
  return (
    // uploaded videos have no caption file yet: nothing to put in a <track>
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <video
      controls
      preload="metadata"
      poster={thumbnailSource(mooc.thumbnail) || undefined}
      className="w-full max-h-[70vh] rounded-md bg-black"
      {...handlers}
    >
      <source src={src} type="video/mp4" />
      {t("Your browser cannot play this video.")}{" "}
      <a href={src} className="underline">
        {t("Download it")}
      </a>
      .
    </video>
  );
};

/** Share of a video the student watched, from 0 to 100. */
const watchedPercent = (mooc, saved) => {
  if (!saved) return 0;
  if (saved.completed) return 100;
  return mooc.durationSeconds ? (saved.position / mooc.durationSeconds) * 100 : 0;
};

/** Student: the module's videos; the one playing is in the URL (?video=<id>), so it can be shared. */
const MoocDetail = ({ moocs = [] }) => {
  const { t } = useTranslation();
  const { moduleId } = useParams();
  const progressQuery = useModuleProgress(moduleId);
  const savedOf = (moocId) => progressQuery.data?.videos?.find((video) => video.moocId === moocId);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = Number(searchParams.get("video"));
  const selectVideo = (videoId) => setSearchParams({ video: String(videoId) }, { replace: true });

  if (!moocs.length) {
    return (
      <div className="bg-surface px-4 md:px-8 py-10 mt-4 rounded-md text-center text-gray">
        {t("No video has been published in this module yet.")}
      </div>
    );
  }

  // the video of the URL, or the first one when it is missing or was removed
  const selected = moocs.find((mooc) => mooc.id === selectedId) ?? moocs[0];
  const src = videoSource(selected.link);
  const others = moocs.filter((mooc) => mooc.id !== selected.id);
  const watched = moocs.filter((mooc) => savedOf(mooc.id)?.completed).length;

  return (
    <div className="bg-surface px-4 md:px-8 lg:px-[100px] py-6 mt-4 rounded-md h-auto">
      <ProgressBar
        className="mb-4 max-w-md"
        label={t("{{watched}} of {{total}} videos watched", { watched, total: moocs.length })}
        percent={(watched / moocs.length) * 100}
      />
      <div className="border border-primary rounded-md p-4 md:p-8">
        {src ? (
          // wait for the saved position, so playback resumes there
          progressQuery.isPending ? (
            <div className="w-full aspect-video rounded-md bg-gray4 animate-pulse" />
          ) : (
            <VideoPlayer
              key={selected.id}
              moduleId={moduleId}
              mooc={selected}
              saved={savedOf(selected.id)}
              src={src}
            />
          )
        ) : (
          <p className="text-center text-red-700 dark:text-red-300 py-10">
            {t("This video link is not valid.")}
          </p>
        )}
      </div>
      <p className="text-center text-xl font-semibold text-primary mt-4">{selected.title}</p>
      {savedOf(selected.id)?.completed && (
        <p className="flex justify-center items-center gap-1 text-sm text-green-700 dark:text-green-300">
          <FaCheckCircle aria-hidden="true" /> {t("Watched")}
        </p>
      )}
      {selected.description && <p className="text-center text-gray mt-1">{selected.description}</p>}
      {others.length > 0 && (
        <div className="mt-4">
          <p className="text-primary font-medium text-lg mb-4">{t("Other videos")}</p>
          <div className="flex gap-4 overflow-x-auto max-w-full pb-4">
            {others.map((mooc) => {
              const thumb = thumbnailSource(mooc.thumbnail);
              const saved = savedOf(mooc.id);
              const percent = watchedPercent(mooc, saved);
              return (
                <button
                  type="button"
                  key={mooc.id}
                  onClick={() => selectVideo(mooc.id)}
                  className="border border-gray rounded-md h-[150px] min-w-[200px] w-[200px] overflow-hidden text-start"
                >
                  <div className="relative flex justify-center items-center bg-gray4 h-[70%]">
                    {thumb ? (
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <img src={images.playBtn} alt="" />
                    )}
                    <span className="absolute end-1 bottom-1">
                      <MoocStatus mooc={mooc} />
                    </span>
                    {saved?.completed && (
                      <span className="absolute start-1 top-1 inline-flex items-center gap-1 rounded bg-surface/90 px-1.5 py-0.5 text-xs font-medium text-green-700 dark:text-green-300">
                        <FaCheckCircle aria-hidden="true" /> {t("Watched")}
                      </span>
                    )}
                    {percent > 0 && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-1 bg-[#57D9A3]"
                        style={{ width: `${Math.min(100, percent)}%` }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="bg-surface h-[30%] flex justify-center items-center px-2">
                    <p className="text-primary font-medium truncate">{mooc.title}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MoocDetail;
