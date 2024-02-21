const { imageTypeOf } = require("../../utils/imageType");

describe("imageTypeOf", () => {
	test.each([
		["png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])],
		["jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])],
		["webp", Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP")])],
	])("recognises %s", (type, bytes) => {
		expect(imageTypeOf(bytes)).toBe(type);
	});

	test.each([
		["HTML", Buffer.from("<html><body>")],
		["SVG", Buffer.from("<svg xmlns=..")],
		["a GIF", Buffer.from("GIF89a......")],
		["a RIFF that is not WebP", Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WAVE")])],
	])("refuses %s", (_label, bytes) => {
		expect(imageTypeOf(bytes)).toBeNull();
	});
});
