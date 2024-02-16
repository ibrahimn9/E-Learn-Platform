import { useSearchParams } from "react-router-dom";
import images from "../constants/images";
import { isSafeHttpUrl } from "../utils/safeUrl";
import { fileUrl } from "../services/http";
import MoocStatus from "./MoocStatus";

/** Uploaded videos are served by the API under /videos; anything else must be http(s). */
const videoSource = (link) => {
  if (typeof link === "string" && link.startsWith("/videos/")) return fileUrl(link);
  return isSafeHttpUrl(link) ? link : null;
};

const thumbnailSource = (thumbnail) =>
  typeof thumbnail === "string" && thumbnail.startsWith("/img/") ? fileUrl(thumbnail) : null;

/** Student: the module's videos; the one playing is in the URL (?video=<id>), so it can be shared. */
const MoocDetail = ({ moocs = [] }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = Number(searchParams.get("video"));
  const selectVideo = (videoId) => setSearchParams({ video: String(videoId) }, { replace: true });

  if (!moocs.length) {
    return (
      <div className="bg-white px-4 md:px-8 py-10 mt-4 rounded-md text-center text-gray">
        No video has been published in this module yet.
      </div>
    );
  }

  // the video of the URL, or the first one when it is missing or was removed
  const selected = moocs.find((mooc) => mooc.id === selectedId) ?? moocs[0];
  const src = videoSource(selected.link);
  const others = moocs.filter((mooc) => mooc.id !== selected.id);

  return (
    <div className="bg-white px-4 md:px-8 lg:px-[100px] py-6 mt-4 rounded-md h-auto">
      <div className="border border-primary rounded-md p-4 md:p-8">
        {src ? (
          // uploaded videos have no caption file yet: nothing to put in a <track>
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video
            key={selected.id}
            controls
            preload="metadata"
            poster={thumbnailSource(selected.thumbnail) || undefined}
            className="w-full max-h-[70vh] rounded-md bg-black"
          >
            <source src={src} type="video/mp4" />
            Your browser cannot play this video.{" "}
            <a href={src} className="underline">
              Download it
            </a>
            .
          </video>
        ) : (
          <p className="text-center text-red-700 py-10">This video link is not valid.</p>
        )}
      </div>
      <p className="text-center text-xl font-semibold text-primary mt-4">{selected.title}</p>
      {selected.description && <p className="text-center text-gray mt-1">{selected.description}</p>}
      {others.length > 0 && (
        <div className="mt-4">
          <p className="text-primary font-medium text-lg mb-4">Other videos</p>
          <div className="flex gap-4 overflow-x-auto max-w-full pb-4">
            {others.map((mooc) => {
              const thumb = thumbnailSource(mooc.thumbnail);
              return (
                <button
                  type="button"
                  key={mooc.id}
                  onClick={() => selectVideo(mooc.id)}
                  className="border border-gray rounded-md h-[150px] min-w-[200px] w-[200px] overflow-hidden text-left"
                >
                  <div className="relative flex justify-center items-center bg-gray4 h-[70%]">
                    {thumb ? (
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <img src={images.playBtn} alt="" />
                    )}
                    <span className="absolute right-1 bottom-1">
                      <MoocStatus mooc={mooc} />
                    </span>
                  </div>
                  <div className="bg-white h-[30%] flex justify-center items-center px-2">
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
