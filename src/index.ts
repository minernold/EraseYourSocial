import express, { type Express } from "express";
import { createServer } from "http";
import { WebSocket, WebSocketServer } from "ws";
import { users, messages } from "./lib/Mongodb.ts";
import cors from "cors";
import cookieParser from "cookie-parser";
import AuthController from "./controllers/AuthController.ts";
import ProfileController from "./controllers/ProfileController.ts";

// -------- Express.js API --------
const app: Express = express();
const port = Number(process.env.PORT) ?? 3000;
app.use(
  cors({
    origin: String(process.env.FRONTEND_URL) || "http://127.0.0.1:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

const authController = new AuthController(users);
const profileController = new ProfileController(users);

//Register a new user
app.post("/register", await authController.Register);

//Login for existing users
app.post("/login", await authController.Login);

//Search for users
app.get(
  "/users/search",
  authController.Authorization,
  await profileController.SearchProfiles,
);

//Load one user's profile
app.get("/users/:username", await profileController.GetUserByName);

// -------- Websocket connection --------
//(live chatting) UNDER DEVELOPMENT
const server = createServer(app);

const wss = new WebSocketServer({ port: Number(process.env.WSS_PORT) ?? 8080 });
wss.on("connection", (ws: WebSocket) => {
  console.log(ws.url + " connected");
});

//Start app
app.listen(port);
