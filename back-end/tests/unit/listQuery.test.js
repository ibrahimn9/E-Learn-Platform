const { listOptions, MAX_LIMIT } = require("../../utils/listQuery");

const spec = {
  sortable: { name: "q.quizName", deadline: "q.timeEnd" },
  defaultSort: "deadline",
  defaultOrder: "desc",
  tieBreaker: "q.id",
};

describe("listOptions", () => {
  test("without page or limit the whole list is returned", () => {
    const options = listOptions({}, spec);
    expect(options.paginate).toBe(false);
    expect(options.orderBy).toBe("q.timeEnd DESC, q.id ASC");
  });

  test("page and limit give the offset", () => {
    const options = listOptions({ page: 3, limit: 10 }, spec);
    expect(options).toMatchObject({ paginate: true, page: 3, limit: 10, offset: 20 });
  });

  test("a limit alone starts at the first page and is capped", () => {
    expect(listOptions({ limit: 5000 }, spec)).toMatchObject({ page: 1, limit: MAX_LIMIT, offset: 0 });
  });

  test("an explicit sort is ascending unless asked otherwise", () => {
    expect(listOptions({ sort: "name" }, spec).orderBy).toBe("q.quizName ASC, q.id ASC");
    expect(listOptions({ sort: "name", order: "desc" }, spec).orderBy).toBe("q.quizName DESC, q.id ASC");
  });

  test("an unknown sort key falls back to the default, never to user text", () => {
    const options = listOptions({ sort: "password; DROP TABLE quizzes" }, spec);
    expect(options.sort).toBe("deadline");
    expect(options.orderBy).not.toMatch(/DROP/);
  });
});
