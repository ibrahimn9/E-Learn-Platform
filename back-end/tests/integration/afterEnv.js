// Database round-trips (bcrypt, migrations) need more than the 5 s default.
jest.setTimeout(20000);

// Close the connection pool after each test file so Jest can exit.
const db = require("../../config/database");

afterAll(async () => {
	await db.end();
});
