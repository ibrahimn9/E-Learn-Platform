const request = require("supertest");
const app = require("../../../app");
const { PASSWORDS } = require("./fixtures");

const ORIGIN = "http://localhost:5173";

/** Headers the CSRF protection expects from the front-end. */
const browserHeaders = (req) => req.set("Origin", ORIGIN).set("X-Requested-With", "XMLHttpRequest");

/** An agent that keeps cookies; every request carries the browser headers. */
const agent = () => {
	const a = request.agent(app);
	const wrap = (method) => (url) => browserHeaders(a[method](url));
	return {
		get: wrap("get"),
		post: wrap("post"),
		put: wrap("put"),
		patch: wrap("patch"),
		delete: wrap("delete"),
		raw: a,
	};
};

/** A signed-in agent (fails the test if sign-in does not succeed). */
const signedIn = async (email, password) => {
	const a = agent();
	const res = await a.post("/api/v1/auth/sign-in").send({ email, password });
	if (res.status !== 200) throw new Error(`sign-in of ${email} failed: ${res.status} ${JSON.stringify(res.body)}`);
	return a;
};

const accounts = {
	admin: ["admin@test.local", PASSWORDS.admin],
	teacher: ["teacher@test.local", PASSWORDS.teacher],
	outsiderTeacher: ["otto@test.local", PASSWORDS.teacher],
	student: ["student@test.local", PASSWORDS.student],
	outsiderStudent: ["olga@test.local", PASSWORDS.student],
};

/** One signed-in agent per fixture account, plus an anonymous one. */
const signInAll = async () => {
	const agents = { anonymous: agent() };
	for (const [name, [email, password]] of Object.entries(accounts)) {
		agents[name] = await signedIn(email, password);
	}
	return agents;
};

module.exports = { app, agent, signedIn, signInAll, browserHeaders, ORIGIN };
