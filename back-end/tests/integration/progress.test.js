const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	const documentSql =
		"INSERT INTO documents (title, type, file, chapter_id) VALUES (?, 'pdf', '/uploads/x.pdf', ?)";
	ids.document = await insert(documentSql, ["Lesson 1", ids.chapter]);
	ids.otherDocument = await insert(documentSql, ["Lesson 2", ids.chapter]);
	const moocSql =
		"INSERT INTO moocs (title, link, module_id, status, duration_seconds) VALUES (?, ?, ?, ?, ?)";
	ids.video = await insert(moocSql, ["Intro", "/videos/a.mp4", ids.module, "ready", 600]);
	ids.processingVideo = await insert(moocSql, ["Next", "/videos/b.avi", ids.module, "processing", null]);
});

const progressUrl = () => `/api/v1/modules/${ids.module}/progress`;
const videoUrl = (id = ids.video) => `/api/v1/moocs/${id}/progress`;

describe("video progress", () => {
	test("a new module has nothing finished", async () => {
		const res = await as.student.get(progressUrl());
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual({
			documents: [],
			videos: [],
			summary: {
				documents: { finished: 0, total: 2 },
				videos: { finished: 0, total: 1 }, // the video still processing does not count
				finished: 0,
				total: 3,
				percent: 0,
			},
		});
	});

	test("the position is saved, and the video counts as watched at 90%", async () => {
		let res = await as.student.put(videoUrl()).send({ position: 125.7 });
		expect(res.status).toBe(200);
		expect(res.body.data).toEqual({ moocId: ids.video, position: 125, completed: false });

		res = await as.student.put(videoUrl()).send({ position: 545 });
		expect(res.body.data.completed).toBe(true);

		// watching again from the start keeps it watched
		res = await as.student.put(videoUrl()).send({ position: 3 });
		expect(res.body.data).toEqual({ moocId: ids.video, position: 3, completed: false });
		const progress = (await as.student.get(progressUrl())).body.data;
		expect(progress.videos).toEqual([{ moocId: ids.video, position: 3, completed: true }]);
		expect(progress.summary.videos).toEqual({ finished: 1, total: 1 });
	});

	test("a position past the end is cut to the duration", async () => {
		const res = await as.student.put(videoUrl()).send({ position: 9000, completed: true });
		expect(res.body.data).toEqual({ moocId: ids.video, position: 600, completed: true });
	});

	test("documents and videos make up the module's percentage", async () => {
		await as.student.put(`/api/v1/documents/${ids.document}/progress`);
		const res = await as.student.get(progressUrl());
		expect(res.body.data.documents).toEqual([ids.document]);
		expect(res.body.data.summary).toMatchObject({ finished: 2, total: 3, percent: 66 });

		const modules = await as.student.get(`/api/v1/students/${ids.student}/modules`);
		expect(modules.body.data).toEqual([
			expect.objectContaining({ id: ids.module, progress: expect.objectContaining({ percent: 66 }) }),
		]);
	});

	test.each([
		[{}, "position is required"],
		[{ position: -1 }, "position must be a number of seconds between 0 and 86400"],
		[{ position: "abc" }, "position must be a number of seconds between 0 and 86400"],
		[{ position: 3, completed: "yes" }, "completed must be true or false"],
	])("%p is refused", async (body, message) => {
		const res = await as.student.put(videoUrl()).send(body);
		expect(res.status).toBe(400);
		expect(res.body.errors.map((error) => error.message)).toContain(message);
	});

	test("a video still processing cannot be tracked yet", async () => {
		const res = await as.student.put(videoUrl(ids.processingVideo)).send({ position: 1 });
		expect(res.status).toBe(409);
	});

	test("only students of the module track videos", async () => {
		expect((await as.outsiderStudent.put(videoUrl()).send({ position: 1 })).status).toBe(403);
		expect((await as.teacher.put(videoUrl()).send({ position: 1 })).status).toBe(403);
		expect((await as.anonymous.put(videoUrl()).send({ position: 1 })).status).toBe(401);
	});
});
