import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { api } from "../test/fakeHttp";
import { renderWithProviders } from "../test/render";
import MoocDetail from "./MoocDetail";

vi.mock("../services/http", () => import("../test/fakeHttp"));

beforeEach(() => api.reset());

const inModule = {
  url: "/student/5/modules/4/moocs",
  path: "/student/:id/modules/:moduleId/:tab",
};

const moocs = [
  { id: 7, title: "Intro", link: "/videos/intro.mp4", status: "ready", durationSeconds: 600 },
  { id: 8, title: "Joins", link: "/videos/joins.mp4", status: "ready", durationSeconds: 300 },
  { id: 9, title: "Indexes", link: "/videos/indexes.mp4", status: "ready", durationSeconds: 300 },
];

const progressOf = (videos) => ({
  data: {
    documents: [],
    videos,
    summary: { finished: 0, total: 3, percent: 0, documents: {}, videos: {} },
  },
});

/** The <video> element, with the playback state jsdom does not simulate. */
const player = async ({ duration = 600, currentTime = 0 } = {}) => {
  const video = await waitFor(() => {
    const element = document.querySelector("video");
    if (!element) throw new Error("no video yet");
    return element;
  });
  let time = currentTime;
  let ended = false;
  Object.defineProperty(video, "duration", { configurable: true, get: () => duration });
  Object.defineProperty(video, "ended", { configurable: true, get: () => ended });
  Object.defineProperty(video, "currentTime", {
    configurable: true,
    get: () => time,
    set: (value) => {
      time = value;
    },
  });
  return {
    video,
    seek: (value) => {
      time = value;
    },
    end: () => {
      ended = true;
    },
  };
};

describe("MoocDetail video progress", () => {
  it("resumes where the student stopped", async () => {
    api.on(
      "GET",
      "/modules/4/progress",
      progressOf([{ moocId: 7, position: 125, completed: false }])
    );
    renderWithProviders(<MoocDetail moocs={moocs} />, inModule);
    const { video } = await player();
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(125);
  });

  it("starts a watched video from the beginning", async () => {
    api.on(
      "GET",
      "/modules/4/progress",
      progressOf([{ moocId: 7, position: 590, completed: true }])
    );
    renderWithProviders(<MoocDetail moocs={moocs} />, inModule);
    const { video } = await player();
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(0);
    expect(screen.getByText("1 of 3 videos watched")).toBeInTheDocument();
  });

  it("saves the position while playing and on pause", async () => {
    api.on("GET", "/modules/4/progress", progressOf([]));
    api.on("PUT", "/moocs/7/progress", ({ position, completed }) => ({
      data: { moocId: 7, position: Math.floor(position), completed },
    }));
    renderWithProviders(<MoocDetail moocs={moocs} />, inModule);
    const { video, seek } = await player();
    fireEvent.loadedMetadata(video);

    seek(10);
    fireEvent.timeUpdate(video);
    expect(api.calls.filter(([method]) => method === "PUT")).toHaveLength(0);

    seek(16);
    fireEvent.timeUpdate(video);
    await waitFor(() =>
      expect(api.calls).toContainEqual([
        "PUT",
        "/moocs/7/progress",
        { position: 16, completed: false },
      ])
    );

    seek(20.5);
    fireEvent.pause(video);
    await waitFor(() =>
      expect(api.calls).toContainEqual([
        "PUT",
        "/moocs/7/progress",
        { position: 20.5, completed: false },
      ])
    );
  });

  it("marks the video watched when it ends", async () => {
    let saved = [];
    api.on("GET", "/modules/4/progress", () => progressOf(saved));
    api.on("PUT", "/moocs/7/progress", () => {
      saved = [{ moocId: 7, position: 600, completed: true }];
      return { data: saved[0] };
    });
    renderWithProviders(<MoocDetail moocs={moocs} />, inModule);
    const { video, seek, end } = await player();
    fireEvent.loadedMetadata(video);
    seek(600);
    end();
    fireEvent.pause(video);
    fireEvent.ended(video);
    await waitFor(() =>
      expect(api.calls).toContainEqual([
        "PUT",
        "/moocs/7/progress",
        { position: 600, completed: true },
      ])
    );
    // the pause that comes with the end is not saved on its own
    expect(api.calls.filter(([method]) => method === "PUT")).toHaveLength(1);
    expect(await screen.findByText("1 of 3 videos watched")).toBeInTheDocument();
  });

  it("shows how far each other video was watched", async () => {
    api.on(
      "GET",
      "/modules/4/progress",
      progressOf([
        { moocId: 8, position: 300, completed: true },
        { moocId: 9, position: 150, completed: false },
      ])
    );
    renderWithProviders(<MoocDetail moocs={moocs} />, inModule);
    const joins = await screen.findByRole("button", { name: /Joins/ });
    await waitFor(() => expect(joins).toHaveTextContent("Watched"));
    expect(screen.getByRole("button", { name: /Indexes/ })).not.toHaveTextContent("Watched");
    expect(screen.getByRole("progressbar", { name: "1 of 3 videos watched" })).toHaveAttribute(
      "aria-valuenow",
      "33"
    );
  });
});
