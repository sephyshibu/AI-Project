import request from "supertest";
import bcrypt from "bcryptjs";
import { App } from "../server/app";
import { userModel } from "../models/UserModel";

// Use a fake user model, so the tests never touch a real database
jest.mock("../models/UserModel", () => ({ userModel: { findOne: jest.fn() } }));
const findOne = userModel.findOne as jest.Mock;

// Fake secrets, used only in tests
process.env.JWT_SECRET = "test-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";

const app = new App().app;

beforeEach(async () => {
  findOne.mockResolvedValue({
    _id: "user-1",
    name: "Test User",
    email: "test@example.com",
    password: await bcrypt.hash("correct-password", 4),
  });
});

test("correct password logs the user in", async () => {
  const res = await request(app).post("/login").send({ email: "test@example.com", password: "correct-password" });
  expect(res.status).toBe(200);
  expect(res.body.token).toBeDefined();
});

test("wrong password is refused with 400", async () => {
  const res = await request(app).post("/login").send({ email: "test@example.com", password: "wrong" });
  expect(res.status).toBe(400);
});

test("login never sends the password hash to the browser", async () => {
  const res = await request(app).post("/login").send({ email: "test@example.com", password: "correct-password" });
  expect(res.body.user.password).toBeUndefined();
});

test("uploading without a token is refused with 401", async () => {
  const res = await request(app).post("/api/upload");
  expect(res.status).toBe(401);
});