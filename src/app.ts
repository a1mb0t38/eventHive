import express, { type Application, type Request, type Response } from "express";
import config from "./config";
const app: Application = express()


app.use(express.json())

app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is root route",

  })
})



export default app;