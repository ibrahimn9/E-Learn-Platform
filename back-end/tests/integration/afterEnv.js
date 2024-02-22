// Database round-trips (bcrypt, migrations) need more than the 5 s default.
jest.setTimeout(20000);

// Close the connection pool after each test file so Jest can exit, once
// the background jobs run in the process (notification emails) are done.
// (the queue is loaded here, not at the top: that would load the real
// mailer before a test file's jest.mock of it applies)
const db = require("../../config/database");

afterAll(async () => {
	await require("../../jobs/queue").closeQueue();
	await db.end();
});
