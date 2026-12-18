import express from "express";
import cookies from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import {
  scrypt,
  randomBytes,
  createHash,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { fresh, defaults } from "./model.ts";
const User = mongoose.model(
  "User",
  new mongoose.Schema({
    email: { type: String, unique: true },
    name: String,
    hash: String,
    refresh: String,
    expires: Date,
    prefs: Object,
  }),
);
const schema = new mongoose.Schema({
  user: String,
  id: String,
  doc: Object,
  version: Number,
});
schema.index({ user: 1, id: 1 }, { unique: true });
const File = mongoose.model("File", schema);
const derive = promisify(scrypt);
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const credentials = z.object({
  email: z.string().email().max(250).toLowerCase(),
  password: z.string().min(10).max(256),
});
const variant = z.number().int().min(0).max(3);
const note = z.object({
  id: z.string().uuid(),
  title: z.string().max(200),
  pages: z.array(z.string()).min(1).max(5000),
  paper: variant,
  machine: variant,
  pinned: z.boolean(),
  archived: z.boolean(),
  deleted: z.boolean(),
  created: z.number(),
  updated: z.number(),
  version: z.number().int().nonnegative(),
});
const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32)
    throw Error("Set JWT_SECRET to a strong random value");
  return s;
};
export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "4mb" }), cookies(), express.static("dist"));
const api = express.Router();
app.use("/api", api);
api.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.get("sec-fetch-site") === "cross-site") {
    res.status(403).json({ error: "Origin denied" });
    return;
  }
  next();
});
api.use("/auth", rateLimit({ windowMs: 60000, limit: 20 }));
api.post("/auth/:action", async (req, res) => {
  const op = req.params.action;
  const refresh = digest(req.cookies.tc || "");
  const options = {
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    httpOnly: true,
    path: "/api/auth",
  };
  const raw = randomBytes(48).toString("base64url"),
    age = 14 * 86400000;
  const rotation = {
    refresh: digest(raw),
    expires: new Date(Date.now() + age),
  };
  if (op === "logout") {
    await User.updateOne({ refresh }, { $unset: { refresh: 1 } });
    res.clearCookie("tc", options).json({});
    return;
  }
  let u;
  if (op === "refresh") {
    u = await User.findOneAndUpdate(
      { refresh, expires: { $gt: new Date() } },
      rotation,
      { new: true },
    );
  } else {
    const { email, password } = credentials.parse(req.body);
    if (op === "register") {
      const salt = randomBytes(16).toString("hex");
      const hash =
        salt +
        "." +
        ((await derive(password, salt, 64)) as Buffer).toString("hex");
      u = await User.create({
        email,
        name: email.split("@")[0],
        hash,
        ...rotation,
      });
    } else if (op === "login") {
      const found = await User.findOne({ email });
      const [salt, key] = (found?.hash || "none." + "0".repeat(128)).split(".");
      if (
        timingSafeEqual(
          (await derive(password, salt, 64)) as Buffer,
          Buffer.from(key, "hex"),
        ) &&
        found
      )
        u = await User.findByIdAndUpdate(found._id, rotation, { new: true });
    }
  }
  if (!u) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  res
    .cookie("tc", raw, { ...options, maxAge: age })
    .json({
      email: u.email,
      token: jwt.sign({ sub: String(u._id), email: u.email }, secret(), {
        expiresIn: "15m",
      }),
    });
});
api.use((req, res, next) => {
  try {
    const payload = jwt.verify(
      (req.get("authorization") || "").slice(7),
      secret(),
      { algorithms: ["HS256"] },
    ) as jwt.JwtPayload;
    if (!payload.sub || !payload.email) throw Error();
    res.locals.user = payload.sub;
    res.locals.email = payload.email;
    next();
  } catch {
    res.status(401).json({ error: "Sign in required" });
  }
});
api.get("/settings", async (_, res) => {
  res.json((await User.findById(res.locals.user))?.prefs || {});
});
api.patch("/settings", async (req, res) => {
  const data = z
    .object({
      paper: variant,
      machine: variant,
      light: z.enum(["Warm", "Neutral", "Dim"]),
      sound: z.boolean(),
      volume: z.number().min(0).max(100),
      size: z.number().min(16).max(30),
      line: z.number().min(1).max(3),
      strict: z.boolean(),
    })
    .partial()
    .parse(req.body);
  const changes = Object.fromEntries(
    Object.entries(data).map(([k, v]) => ["prefs." + k, v]),
  );
  res.json(
    (
      await User.findByIdAndUpdate(
        res.locals.user,
        { $set: changes },
        { new: true },
      )
    )?.prefs,
  );
});
api.all(["/documents", "/sync/pull"], async (req, res, next) => {
  if (req.method !== (req.path === "/documents" ? "GET" : "POST")) {
    next();
    return;
  }
  const after = z
    .string()
    .max(64)
    .parse(req.query.after ?? req.body?.after ?? "");
  const docs = await File.find({
    user: res.locals.user,
    id: { $gt: after },
    ...(req.method === "GET" ? { "doc.deleted": false } : {}),
  })
    .sort({ id: 1 })
    .limit(50);
  res.json({ docs: docs.map((x) => x.doc) });
});
api.all(
  ["/documents", "/documents/:id", "/documents/:id/:op", "/sync/push"],
  async (req, res) => {
    const user = res.locals.user,
      owner = res.locals.email;
    const push = req.path === "/sync/push";
    const id = z
      .string()
      .uuid()
      .parse(push ? req.body.id : req.params.id || randomUUID());
    const old = (await File.findOne({ user, id }))?.doc;
    if (req.params.id && !old) {
      res.status(404).json({ error: "Missing document" });
      return;
    }
    if (req.method === "GET") {
      res.json({ doc: old });
      return;
    }
    let data;
    const op = req.params.op;
    if (push && req.method === "POST") data = note.parse(req.body);
    else if (req.method === "POST" && !req.params.id)
      data = note.parse({ ...fresh(defaults), ...req.body, id, version: 0 });
    else if (old && req.method === "POST" && op === "duplicate")
      data = {
        ...old,
        id: randomUUID(),
        created: Date.now(),
        version: 0,
        title: old.title.slice(0, 190) + " copy",
      };
    else if (old && req.method === "DELETE") data = { ...old, deleted: true };
    else if (old && req.method === "PATCH") {
      const changes =
        op === "pin"
          ? { pinned: !old.pinned }
          : op === "archive"
            ? { archived: !old.archived }
            : req.body;
      data = note.parse({ ...old, ...changes, id });
    } else {
      res.sendStatus(405);
      return;
    }
    const doc = {
      ...data,
      updated: Date.now(),
      owner,
      dirty: false,
      version: data.version + 1,
    };
    const filter = { user, id: data.id };
    let written;
    try {
      written = await File.findOneAndUpdate(
        { ...filter, version: data.version },
        { $set: { doc, version: doc.version } },
        { upsert: data.version === 0, new: true },
      );
    } catch (e: any) {
      if (e.code !== 11000) throw e;
    }
    if (!written) {
      res
        .status(push ? 200 : 409)
        .json({ conflict: true, doc: (await File.findOne(filter))?.doc });
      return;
    }
    res.json({ doc });
  },
);
const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
  const status =
    err instanceof z.ZodError
      ? 400
      : err.code === 11000
        ? 409
        : err.status || 500;
  res
    .status(status)
    .json({
      error:
        status === 400
          ? "Invalid input"
          : status === 409
            ? "Already exists"
            : "Request failed",
    });
};
app.use(errors);
if (process.env.NODE_ENV !== "test") {
  secret();
  await mongoose.connect(process.env.MONGODB_URI!);
  await Promise.all([User.init(), File.init()]);
  app.listen(Number(process.env.PORT || 3000));
}
