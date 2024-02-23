const { changedFields, describe: describeAction } = require("../../middlewares/audit");

test("changedFields names the fields of an update in words", () => {
	expect(changedFields({ fullName: "x", cohortId: 3, groupNumber: 2 })).toBe("full name, cohort, group number");
	expect(changedFields({})).toBe("");
	expect(changedFields(undefined)).toBe("");
});

test("shared descriptions", () => {
	expect(describeAction.created("teacher")({ body: { fullName: "Tess", email: "t@x.y" } })).toBe(
		"Created teacher Tess <t@x.y>"
	);
	expect(describeAction.imported("students")({ response: { data: { imported: 12 } } })).toBe(
		"Imported 12 students from a CSV file"
	);
	expect(describeAction.updated("module")({ body: {}, label: "Databases" })).toBe("Updated module Databases: no change");
	expect(describeAction.deleted("cohort")({ label: "2CS ISI G1" })).toBe("Deleted cohort 2CS ISI G1");
});
