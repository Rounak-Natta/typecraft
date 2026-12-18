import { it } from "vitest";
import request from "supertest";
import { app } from "./server";
it("requires an account for documents", async () => {
  await request(app).get("/api/documents").expect(401);
});
it("validates sign up input", async () => {
  await request(app)
    .post("/api/auth/register")
    .send({ email: "bad" })
    .expect(400);
});
it("rejects unauthenticated uploads", async () => {
  await request(app).post("/api/sync/push").send({}).expect(401);
});
