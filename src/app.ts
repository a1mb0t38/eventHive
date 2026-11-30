import express, { type Application, type Request, type Response } from "express";
import config from "./config";
import { userAuth } from "./modules/auth/auth.route";
import cookieParser from "cookie-parser";
const app: Application = express()


app.use(express.json())
app.use(cookieParser())

app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",

  })
})

app.use("/api/v1/auth", userAuth)

export default app;