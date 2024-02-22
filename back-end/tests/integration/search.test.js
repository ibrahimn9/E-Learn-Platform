const db = require("../../config/database");
const { seedSchool } = require("./helpers/fixtures");
const { signInAll } = require("./helpers/agents");

let ids;
let as;
const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;
const find = (agent, q) => agent.get(`/api/v1/search?q=${encodeURIComponent(q)}`);
const titles = (kind) => kind.items.map((item) => item.title ?? item.name);

beforeAll(async () => {
	ids = await seedSchool();
	as = await signInAll();
	// Databases (seeded): taught to G1 by `teacher`, its chapter is "Normal forms"
	await insert("INSERT INTO documents (title, description, type, file, chapter_id) VALUES (?, ?, 'Cours', '/uploads/a.pdf', ?)", [
		"Third normal form",
		"Course notes",
		ids.chapter,
	]);
	await insert("INSERT INTO documents (title, description, type, file, chapter_id) VALUES (?, ?, 'TD', '/uploads/b.pdf', ?)", [
		"Exercise sheet 4",
		"Decompose to BCNF, a normal form stricter than 3NF",
		ids.chapter,
	]);
	await insert("INSERT INTO moocs (title, description, link, module_id, status) VALUES (?, ?, '/videos/a.mp4', ?, 'ready')", [
		"Normalisation in practice",
		"A worked example",
		ids.module,
	]);
	await insert("INSERT INTO moocs (title, description, link, module_id, status) VALUES (?, ?, '/videos/b.mp4', ?, 'processing')", [
		"Normalisation, part 2",
		"Still converting",
		ids.module,
	]);
	// a module nobody of the test school takes
	ids.otherModule = await insert(
		"INSERT INTO modules (name, description, semester, editor_id) VALUES ('Networks', 'Normal traffic and routing', 'S2', ?)",
		[ids.outsiderTeacher]
	);
	const otherChapter = await insert("INSERT INTO chapters (title, module_id) VALUES ('Routing', ?)", [ids.otherModule]);
	await insert("INSERT INTO documents (title, type, file, chapter_id) VALUES ('Normal routing tables', 'Cours', '/uploads/c.pdf', ?)", [
		otherChapter,
	]);
});

describe("search", () => {
	test("a student finds documents and ready videos of their modules, title matches first", async () => {
		const res = await find(as.student, "normal");
		expect(res.status).toBe(200);
		const { query, documents, videos, modules } = res.body.data;
		expect(query).toBe("normal");
		// the chapter title "Normal forms" matches the exercise sheet too, after the title match
		expect(titles(documents)).toEqual(["Third normal form", "Exercise sheet 4"]);
		expect(documents.items[0]).toEqual(
			expect.objectContaining({ chapterTitle: "Normal forms", moduleId: ids.module, moduleName: "Databases" })
		);
		expect(titles(videos)).toEqual(["Normalisation in practice"]);
		// Networks matches by its description but is not theirs
		expect(modules.items).toEqual([]);
	});

	test("a teacher also finds the videos still being converted", async () => {
		const { videos } = (await find(as.teacher, "normalisation")).body.data;
		expect(titles(videos)).toEqual(["Normalisation in practice", "Normalisation, part 2"]);
	});

	test("an admin searches everything", async () => {
		const { modules, documents } = (await find(as.admin, "normal")).body.data;
		expect(titles(modules)).toEqual(["Networks"]);
		expect(titles(documents)).toContain("Normal routing tables");
	});

	test("modules by name, and nothing for those who do not take them", async () => {
		expect(titles((await find(as.student, "datab")).body.data.modules)).toEqual(["Databases"]);
		expect((await find(as.outsiderStudent, "datab")).body.data.modules.items).toEqual([]);
		expect((await find(as.outsiderTeacher, "datab")).body.data.modules.items).toEqual([]);
	});

	test("LIKE wildcards are searched as text", async () => {
		const { documents } = (await find(as.admin, "100%")).body.data;
		expect(documents.items).toEqual([]);
	});

	test("says when there are more than ten of a kind", async () => {
		for (let i = 1; i <= 11; i += 1) {
			await insert("INSERT INTO documents (title, type, file, chapter_id) VALUES (?, 'TP', '/uploads/x.pdf', ?)", [
				`Lab ${i}`,
				ids.chapter,
			]);
		}
		const { documents } = (await find(as.student, "lab ")).body.data;
		expect(documents.items).toHaveLength(10);
		expect(documents.more).toBe(true);
	});

	test("needs 2 to 100 characters and a session", async () => {
		const short = await find(as.student, " a ");
		expect(short.status).toBe(400);
		expect(short.body.errors).toContainEqual({ field: "q", message: "Search for 2 to 100 characters" });
		expect((await as.student.get("/api/v1/search")).status).toBe(400);
		const { agent } = require("./helpers/agents");
		expect((await agent().get("/api/v1/search?q=normal")).status).toBe(401);
	});
});
