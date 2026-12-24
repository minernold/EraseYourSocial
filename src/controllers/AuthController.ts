import { type Request, type Response, type NextFunction, json } from "express";
import type { Collection, Document } from "mongodb";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type User from "../types/UserIF.ts";

export default class AuthController {
  private SaltRounds: number;
  private readonly secretKey: string;
  private users: Collection<User> | undefined;
  constructor(users: Collection<User> | undefined) {
    this.users = users;
    this.SaltRounds = 12;
    this.secretKey = process.env.SECRET_KEY ?? "";
  }

  //JWT TOKEN VERIFICATION
  Authorization(req: Request, res: Response, next: NextFunction) {
    if (!this.secretKey || !this.users)
      return res.status(500).json({ error: "Incorrect server configuration" });

    try {
      const token = req.cookies.token;
      console.log(token);
      if (!token) return res.status(401).json({ error: "Unauthorized" });
      res.locals.user = jwt.verify(token, this.secretKey, {
        algorithms: ["HS256"],
        ignoreExpiration: false,
      });
    } catch {
      return res.status(401).json({ error: "Unauthorized" });
    }

    next();
  }

  //LOGIN
  async Login(req: Request, res: Response) {
    if (!this.secretKey || !this.users)
      return res.status(500).json({ error: "Incorrect server configuration" });

    try {
      const { email, password } = req.body ?? {};
      if (typeof email != "string" || typeof password != "string") {
        return res
          .status(400)
          .json({ error: "Email and password are required" });
      }

      const user = await this.users?.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.password!)))
        return res
          .status(401)
          .json({ error: "Unauthorized, email or password doesn't exist!" });

      const token: string | Error = this.CreateJWTToken(
        user._id.toString() ?? "",
      );
      if (!token || token instanceof Error)
        return res
          .status(401)
          .json({ error: "Server failed to create token, try to login again" });

      res
        .cookie("token", token, { httpOnly: true, sameSite: "lax" })
        .status(202)
        .json({ ok: true });
      return;
    } catch (error) {
      //Error handling
      console.error(
        error instanceof Error ? error.message : "Something went wrong!",
      );
      return res
        .status(500)
        .json({ error: "Something went wrong please try again!" });
    }
  }

  //REGISTRATION
  async Register(req: Request, res: Response) {
    if (!this.users)
      return res
        .status(500)
        .json({ error: "Something went wrong on the server." });

    let { email, password, username, birthDate } = req.body;

    if (!email.includes("@") || !email.includes("."))
      return res.status(400).json({ error: "The given email doesn't exist!" });

    if ((await this.users?.findOne({ email: email })) != undefined)
      return res
        .status(403)
        .json({ error: "This email is already registered!" });

    if (await this.CheckUsername(username))
      return res.status(406).json({ error: "Username already exists." });

    if (String(password).length < 6)
      return res
        .status(406)
        .json({ error: "Password should be atleast 6 characters long." });

    password = await this.PasswordHashing(req.body.password);
    try {
      await this.users?.insertOne({
        email: email,
        password: password,
        username: username,
        birthDate: birthDate,
      });
      res.json(201);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error:
          error instanceof Error ? error.message : "Something broke try again!",
      });
    }
  }

  //CHECK IF USER EXISTS
  async CheckUsername(searchedUsername: string): Promise<boolean> {
    const user = await this.users!.findOne({ username: searchedUsername });
    return user ? true : false;
  }

  //PASSWORD HASHING
  async PasswordHashing(password: string): Promise<string> {
    const hashed = await bcrypt.hash(password, this.SaltRounds);
    return hashed;
  }

  //JWT TOKEN CREATION
  CreateJWTToken(userId: string) {
    if (typeof userId != "string" || !this.secretKey)
      return new Error("UserId is not a string");
    const token: string = jwt.sign({ userId: userId }, this.secretKey, {
      expiresIn: "1d",
      algorithm: "HS256",
    });
    return token;
  }
}
