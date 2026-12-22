import express, { type Express, type Request, type Response } from "express";
import WebSocket, { WebSocketServer } from "ws";
import cors from "cors";
import cookieParser from "cookie-parser";
import { Collection, MongoClient } from "mongodb";
import { connectToMongoDB } from "./lib/Mongodb.ts";
import type User from "./types/User.ts";
import AuthController from "./controllers/AuthController.ts";
import ProfileController from "./controllers/ProfileController.ts";
import type Message from "./types/Message.ts";

//Websocket connection (live chatting)
const wss = new WebSocketServer({ port: Number(process.env.WSS_PORT) ?? 8080 });
wss.on("connection", (ws: WebSocket) => {
  console.log(ws.url + " connected");
});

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

//database connection
const client: MongoClient | undefined = await connectToMongoDB();
const users: Collection<User> | undefined = client
  ? client.db("suli").collection<User>("users")
  : undefined;
const messages: Collection<Message> | undefined = client
  ? client.db("suli").collection<Message>("messsages")
  : undefined;

const authController = new AuthController(users);
const profileController = new ProfileController(users);

//Register a new user
app.post("/register", authController.Register);

//Login for existing users
app.post("/login", authController.Login);

//Search for users
app.get(
  "/users/search",
  authController.Authorization,
  profileController.SearchProfiles,
);

//Load one user's profile
app.get("/users/:username", await profileController.GetUserByName);

//Start app
app.listen(port);
