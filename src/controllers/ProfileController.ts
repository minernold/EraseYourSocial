import type { Collection, Document } from "mongodb";
import type { Request, Response } from "express";
import type User from "../types/UserIF.ts";

export default class ProfileController {
  private users: Collection<User> | undefined;
  constructor(users: Collection<User> | undefined) {
    this.users = users;
  }

  //RETURN USER'S PROFILE
  async GetUserByName(req: Request, res: Response) {
    if (!this.users)
      return res.status(500).json({ error: "Bad server configuration" });

    const { username } = req.params;
    if (!username) {
      res.status(400).json({ error: "Bad request" });
      return;
    }
    try {
      const userData = await this.users.findOne(
        { username },
        { projection: { username: 1 } },
      );

      if (!userData) {
        res.status(404).json({ error: "User doesn't exist" });
        return;
      }

      res.status(200).json(userData);
    } catch (error) {
      console.error(
        error instanceof Error ? error.message : "Error in ProfileController",
      );
      res.status(500).json({ error: "Failed to fetch user data" });
    }
  }

  //RETURN USERS WITH CORRECT NAMES
  async SearchProfiles(req: Request, res: Response) {
    if (!this.users)
      return res.status(500).json({ error: "Bad server configuration" });

    const q = typeof req.query.q == "string" ? req.query.q.trim() : "";
    if (q.length < 3) return res.json([]);

    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    try {
      const results = await this.users
        .find(
          { username: { $regex: `^${safe}`, $options: "i" } },
          {
            projection: {
              username: 1,
            },
          },
        )
        .limit(10)
        .toArray();
      res.status(200).json(results);
    } catch (error) {
      console.error(
        error instanceof Error
          ? error.message
          : "Something went wrong at searching for a profile",
      );
      res
        .status(500)
        .json({ error: "Something went wrong on the server side." });
    }
  }

  async GetUsernameFromId(_id: string) {
    const user = await this.users?.findOne(
      { _id },
      { projection: { username: 1 } },
    );
    return user ? user.username : false;
  }
}
