import { MongoClient, type Collection } from "mongodb";
import type User from "../types/UserIF.ts";
import type Message from "../types/MessageIF.ts";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");

const client = new MongoClient(uri);
await client.connect();
console.log("You successfully connected to MongoDB!");

const db = client.db("suli");

export const users: Collection<User> = db.collection<User>("users");
export const messages: Collection<Message> = db.collection<Message>("messages");

export async function disconnectFromMongoDB() {
  await client.close();
}
