const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const { listUsers, getUser } = require("../controllers/userController");
const { searchUserValidator } = require("../validators/userValidator");

// /api/v1/users (admins only)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("admin"));

router.get("/", searchUserValidator, listUsers);
router.get("/:userId", getUser);

/**
 * @openapi
 * tags:
 *   - name: Users
 *     description: The admin's directory of the accounts they created
 *
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: Search the accounts (admin)
 *     description: >
 *       Students and teachers the admin created. Teachers come with their
 *       modules; `role=editor` lists the editor of each module instead (not paged).
 *     parameters:
 *       - { name: role, in: query, schema: { type: string, enum: [student, teacher, editor] } }
 *       - { name: name, in: query, schema: { type: string, maxLength: 255 }, description: Part of the full name }
 *       - { name: email, in: query, schema: { type: string, maxLength: 255 }, description: Part of the email }
 *       - { name: sort, in: query, schema: { type: string, enum: [name, email, role, createdAt], default: name } }
 *       - { $ref: "#/components/parameters/Order" }
 *       - { $ref: "#/components/parameters/Page" }
 *       - { $ref: "#/components/parameters/Limit" }
 *     responses:
 *       200:
 *         description: The matching accounts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { type: array, items: { $ref: "#/components/schemas/User" } }
 *                 meta: { $ref: "#/components/schemas/ListMeta" }
 *       400: { $ref: "#/components/responses/BadRequest" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *
 * /users/{userId}:
 *   get:
 *     tags: [Users]
 *     summary: One account (admin)
 *     parameters:
 *       - { name: userId, in: path, required: true, schema: { type: integer } }
 *       - { name: role, in: query, schema: { type: string, enum: [student, teacher] }, description: "When given, the account must have it" }
 *     responses:
 *       200:
 *         description: The account
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data: { $ref: "#/components/schemas/User" }
 *                 role: { type: string }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 */

module.exports = router;
