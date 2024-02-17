/*
 * A stand-in for src/services/http.js, so a test runs the real services and
 * query hooks against answers it chooses:
 *
 *   vi.mock("../services/http", () => import("../test/fakeHttp"));
 *   api.on("GET", "/users?role=student", { data: [student] });
 *   api.on("DELETE", "/students/5", () => { throw apiError(409, "Has submissions") });
 *   expect(api.calls).toContainEqual(["DELETE", "/students/5", undefined]);
 *
 * A request with no answer fails with a 404 naming it.
 */
export const API_URL = "http://api.test";
export const SESSION_EXPIRED_EVENT = "elearn:session-expired";
export const fileUrl = (path = "") => `${API_URL}/${String(path).replace(/^\/+/, "")}`;

const answers = new Map();

export const api = {
  /** @type {[string, string, unknown][]} method, URL with its query, body */
  calls: [],
  /** `answer` is the response body, or a function of the request body that returns or throws it. */
  on(method, url, answer) {
    answers.set(`${method} ${url}`, answer);
    return api;
  },
  reset() {
    answers.clear();
    api.calls = [];
  },
};

const request =
  (method) =>
  async (url, ...args) => {
    const withBody = method === "POST" || method === "PUT" || method === "PATCH";
    const body = withBody ? args[0] : undefined;
    const config = withBody ? args[1] : args[0];
    const params = config?.params && new URLSearchParams(config.params).toString();
    const key = `${method} ${url}${params ? `?${params}` : ""}`;
    api.calls.push([method, key.slice(method.length + 1), body]);
    if (!answers.has(key)) {
      const message = `No fake answer for ${key}`;
      throw Object.assign(new Error(message), { response: { status: 404, data: { message } } });
    }
    const answer = answers.get(key);
    return { data: typeof answer === "function" ? await answer(body) : answer };
  };

export default {
  get: request("GET"),
  post: request("POST"),
  put: request("PUT"),
  patch: request("PATCH"),
  delete: request("DELETE"),
};
