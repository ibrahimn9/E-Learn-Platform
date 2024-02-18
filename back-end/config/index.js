/**
 * Central application configuration.
 *
 * Environment variables are loaded once (from `.env` when present) and
 * validated here, so the rest of the code base never reads `process.env`
 * directly. The process exits early with a clear message when a required
 * variable is missing.
 */
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const env = process.env;

const required = ["DB_HOST", "DB_USER", "DB_NAME", "JWT_SECRET_KEY"];
const missing = required.filter((name) => !env[name]);
if (missing.length && env.NODE_ENV !== "test") {
	// eslint-disable-next-line no-console
	console.error(
		`Missing required environment variables: ${missing.join(", ")}.\n` +
			"Copy back-end/.env.example to back-end/.env and fill it in."
	);
	process.exit(1);
}

const toInt = (value, fallback) => {
	const parsed = Number.parseInt(value, 10);
	return Number.isNaN(parsed) ? fallback : parsed;
};

const nodeEnv = env.NODE_ENV || "development";

/**
 * Express "trust proxy": how many reverse proxies sit in front of the API.
 * Accepts a hop count, true/false, or a list of addresses/subnets.
 */
const parseTrustProxy = (value) => {
	if (value === undefined || value === "") return false;
	if (value === "true") return true;
	if (value === "false") return false;
	if (/^\d+$/.test(value)) return Number(value);
	return value.split(",").map((entry) => entry.trim()).filter(Boolean);
};

const config = {
	env: nodeEnv,
	isProduction: nodeEnv === "production",
	isDevelopment: nodeEnv === "development",
	isTest: nodeEnv === "test",
	port: toInt(env.PORT, 3000),

	/** pino level: fatal, error, warn, info, debug, trace or silent. */
	logLevel: env.LOG_LEVEL || (nodeEnv === "test" ? "silent" : "info"),

	/** Public URL of the React application (used in emails and CORS). */
	frontendUrl: (env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, ""),
	/** Public URL of this API (used to build links to uploaded files). */
	apiUrl: (env.API_URL || `http://localhost:${toInt(env.PORT, 3000)}`).replace(
		/\/$/,
		""
	),

	/** Reverse proxies to trust for the client IP and protocol (TRUST_PROXY). */
	trustProxy: parseTrustProxy(env.TRUST_PROXY),

	/**
	 * Folder holding uploaded files (uploads/, videos/, img/). Point it at a
	 * persistent volume in production; defaults to back-end/public.
	 */
	storageDir: path.resolve(env.STORAGE_DIR || path.join(__dirname, "..", "public")),

	/** Origins allowed to call the API (comma separated CORS_ORIGINS, defaults to FRONTEND_URL). */
	corsOrigins: (env.CORS_ORIGINS || env.FRONTEND_URL || "http://localhost:5173")
		.split(",")
		.map((origin) => origin.trim().replace(/\/$/, ""))
		.filter(Boolean),

	db: {
		host: env.DB_HOST,
		port: toInt(env.DB_PORT, 3306),
		user: env.DB_USER,
		password: env.DB_PASSWORD || "",
		database: env.DB_NAME,
		connectionLimit: toInt(env.DB_CONNECTION_LIMIT, 10),
		// startup: how often to retry before giving up
		connect: {
			retries: toInt(env.DB_CONNECT_RETRIES, 5),
			delayMs: toInt(env.DB_CONNECT_DELAY_MS, 2000),
		},
	},

	jwt: {
		secret: env.JWT_SECRET_KEY,
		expiresIn: env.JWT_EXPIRES_IN || "7d",
	},

	/** Redis for the background job queue; without it jobs run in the API process. */
	redisUrl: env.REDIS_URL || null,
	/** Jobs one worker process runs at the same time. */
	workerConcurrency: toInt(env.WORKER_CONCURRENCY, 1),

	email: {
		host: env.EMAIL_HOST,
		port: toInt(env.EMAIL_PORT, 587),
		user: env.EMAIL_USER,
		password: env.EMAIL_PASSWORD,
		from: env.EMAIL_FROM || env.EMAIL_USER,
		/** Name shown in emails and their subjects. */
		appName: env.APP_NAME || "E-Learn",
		/** Absolute URL of a logo for emails; the app name is shown without it. */
		logoUrl: env.EMAIL_LOGO_URL || null,
		/** Address shown in the email footer for questions (optional). */
		supportEmail: env.EMAIL_SUPPORT || null,
	},
};

module.exports = config;
