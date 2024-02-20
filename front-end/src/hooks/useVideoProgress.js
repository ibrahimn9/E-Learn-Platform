import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { keys } from "../queries";
import progress from "../services/progress";

/** Seconds of playback between two saves while the video plays. */
export const SAVE_EVERY_SECONDS = 15;
/** Saved positions this close to the start or the end are not resumed. */
const RESUME_MARGIN_SECONDS = 5;

/**
 * Keeps a student's place in a video on the server: the position is saved
 * every SAVE_EVERY_SECONDS of playback, on pause and at the end (which
 * marks the video watched), and playback resumes there next time.
 * Returns the event handlers to spread on the <video> element.
 *
 * @param {number|string} moduleId
 * @param {{ id: number }} mooc
 * @param {{ position: number, completed: boolean } | undefined} saved
 */
const useVideoProgress = (moduleId, mooc, saved) => {
  const queryClient = useQueryClient();
  const progressKey = keys.moduleProgress(moduleId);
  const lastSaved = useRef(0);

  const mutation = useMutation({
    mutationFn: (/** @type {{ position: number, completed: boolean }} */ { position, completed }) =>
      progress.saveVideoProgress(mooc.id, { position, completed }),
    onSuccess: (response) => {
      const entry = response.data.data;
      let newlyWatched = false;
      queryClient.setQueryData(progressKey, (/** @type {any} */ data) => {
        if (!data) return data;
        const before = data.videos.find((video) => video.moocId === entry.moocId);
        newlyWatched = entry.completed && !before?.completed;
        const videos = data.videos.filter((video) => video.moocId !== entry.moocId);
        // a watched video stays watched on the server
        videos.push({ ...entry, completed: entry.completed || Boolean(before?.completed) });
        return { ...data, videos };
      });
      if (newlyWatched) {
        queryClient.invalidateQueries({ queryKey: progressKey });
        queryClient.invalidateQueries({ queryKey: ["student-modules"] });
      }
    },
  });

  const save = (video, completed = false) => {
    lastSaved.current = video.currentTime;
    mutation.mutate({ position: video.currentTime, completed });
  };

  return {
    onLoadedMetadata: (event) => {
      const video = event.currentTarget;
      const position = saved?.position ?? 0;
      if (
        !saved?.completed &&
        position > RESUME_MARGIN_SECONDS &&
        position < video.duration - RESUME_MARGIN_SECONDS
      ) {
        video.currentTime = position;
      }
      lastSaved.current = video.currentTime;
    },
    onTimeUpdate: (event) => {
      const video = event.currentTarget;
      if (Math.abs(video.currentTime - lastSaved.current) >= SAVE_EVERY_SECONDS) save(video);
    },
    onPause: (event) => {
      // "pause" also fires when the video ends: "ended" saves that one
      if (!event.currentTarget.ended) save(event.currentTarget);
    },
    onEnded: (event) => save(event.currentTarget, true),
  };
};

export default useVideoProgress;
