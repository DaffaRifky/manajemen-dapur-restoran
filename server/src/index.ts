import express, {  type Request, type Response } from "express";
import { authRouter } from "./routes/auth";
import { menuRouter } from "./routes/menu";
import { staffRouter } from "./routes/staff";

const app = express();

app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/menu", menuRouter);
app.use("/api", staffRouter);

app.get("/", async (req:Request, res: Response) => {
  res.send("server is running")
})
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});