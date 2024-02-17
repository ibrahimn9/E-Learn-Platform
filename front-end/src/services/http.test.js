import { afterEach, describe, expect, it, vi } from "vitest";
import http, { API_URL, SESSION_EXPIRED_EVENT, fileUrl } from "./http";

// the response interceptor, as axios calls it on a failed request
const onRejected = (status, url) =>
  http.interceptors.response.handlers[0].rejected({ config: { url }, response: { status } });

describe("http", () => {
  const listener = vi.fn();
  window.addEventListener(SESSION_EXPIRED_EVENT, listener);
  afterEach(() => listener.mockClear());

  it("sends the session cookie and the CSRF header to the API", () => {
    expect(http.defaults.baseURL).toBe(`${API_URL}/api/v1`);
    expect(http.defaults.withCredentials).toBe(true);
    expect(http.defaults.headers["X-Requested-With"]).toBe("XMLHttpRequest");
  });

  it("announces an expired session on a 401", async () => {
    await expect(onRejected(401, "/modules/4")).rejects.toBeTruthy();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it.each(["/auth/me", "/auth/sign-in"])(
    "expects a 401 from %s for anonymous visitors",
    async (url) => {
      await expect(onRejected(401, url)).rejects.toBeTruthy();
      expect(listener).not.toHaveBeenCalled();
    }
  );

  it("leaves other errors to the caller", async () => {
    await expect(onRejected(403, "/modules/4")).rejects.toEqual(
      expect.objectContaining({ response: { status: 403 } })
    );
    expect(listener).not.toHaveBeenCalled();
  });

  it("builds file URLs without a double slash", () => {
    expect(fileUrl("/uploads/a.pdf")).toBe(`${API_URL}/uploads/a.pdf`);
    expect(fileUrl("videos/b.mp4")).toBe(`${API_URL}/videos/b.mp4`);
  });
});
