jest.mock("../../models/notification.model", () => ({ createForUsers: jest.fn() }));
jest.mock("../../models/moduleCohort.model", () => ({ getStudentIds: jest.fn() }));
jest.mock("../../models/module.model", () => ({ findById: jest.fn() }));
jest.mock("../../jobs/queue", () => ({ enqueue: jest.fn() }));

const Notification = require("../../models/notification.model");
const ModuleCohort = require("../../models/moduleCohort.model");
const Module = require("../../models/module.model");
const { enqueue } = require("../../jobs/queue");
const notifications = require("../../services/notificationService");

beforeEach(() => {
	jest.clearAllMocks();
	jest.mocked(Module.findById).mockResolvedValue([[{ id: 4, name: "Databases" }]]);
	jest.mocked(ModuleCohort.getStudentIds).mockResolvedValue([[{ id: 21 }, { id: 22 }, { id: 21 }]]);
	jest.mocked(Notification.createForUsers).mockResolvedValue([{ affectedRows: 2 }]);
	jest.mocked(enqueue).mockResolvedValue();
});

describe("notification triggers", () => {
	test("each student once, then one email job", async () => {
		const count = await notifications.assignmentCreated({
			name: "ER model",
			moduleId: 4,
			timeEnd: new Date("2024-02-26T10:00:00Z"),
		});
		expect(count).toBe(2);
		const expected = {
			type: "assignment",
			title: "New assignment in Databases: ER model",
			body: "To hand in before Mon 26 Feb, 10:00 UTC.",
			link: "modules/4/assignments",
		};
		expect(Notification.createForUsers).toHaveBeenCalledWith([21, 22], expected);
		expect(enqueue).toHaveBeenCalledWith("send-notification-emails", { userIds: [21, 22], notification: expected });
	});

	test("a module without students notifies nobody", async () => {
		jest.mocked(ModuleCohort.getStudentIds).mockResolvedValue([[]]);
		expect(await notifications.quizCreated({ quizName: "Joins", moduleId: 4, timeEnd: new Date(), duration: 10 })).toBe(0);
		expect(enqueue).not.toHaveBeenCalled();
	});

	test("a failure is logged, never thrown at the caller", async () => {
		jest.mocked(Notification.createForUsers).mockRejectedValue(new Error("Deadlock"));
		await expect(
			notifications.workGraded({ studentId: 21, assignment: { name: "ER model", maxGrade: 20 }, grade: 12 })
		).resolves.toBe(0);
		jest.mocked(enqueue).mockRejectedValue(new Error("Redis down"));
		jest.mocked(Notification.createForUsers).mockResolvedValue([{ affectedRows: 1 }]);
		await expect(
			notifications.workGraded({ studentId: 21, assignment: { name: "ER model", maxGrade: 20 }, grade: 12 })
		).resolves.toBe(0);
	});
});
