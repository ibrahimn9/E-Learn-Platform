/**
 * The type of an image from its first bytes, whatever its name says: an
 * HTML page renamed photo.png is not an image.
 */
const fs = require("fs");

const SIGNATURES = [
	{ type: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
	{ type: "jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
	{
		type: "webp",
		test: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
	},
];

/** "png", "jpeg" or "webp" for the bytes, or null. */
const imageTypeOf = (bytes) => SIGNATURES.find((signature) => signature.test(bytes))?.type ?? null;

/** The image type of a file on disk, from its first 12 bytes. */
const imageTypeOfFile = async (filePath) => {
	const handle = await fs.promises.open(filePath, "r");
	try {
		const buffer = Buffer.alloc(12);
		const { bytesRead } = await handle.read(buffer, 0, 12, 0);
		return bytesRead < 12 ? null : imageTypeOf(buffer);
	} finally {
		await handle.close();
	}
};

module.exports = { imageTypeOf, imageTypeOfFile };
