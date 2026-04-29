import express from "express"
import dotenv from "dotenv"
dotenv.config({ override: true })
import connectDb from "./config/db.js"
import authRouter from "./routes/auth.routes.js"
import cors from "cors"
import cookieParser from "cookie-parser"
import userRouter from "./routes/user.routes.js"
import aiRouter from "./routes/ai.routes.js"
import youtubeRouter from "./routes/youtube.routes.js"

const app = express()
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))
const port = process.env.PORT || 5000
app.use(express.json())
app.use(cookieParser())
app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)
app.use("/api/ai",aiRouter)
app.use("/api/youtube",youtubeRouter)

app.listen(port, () => {
    console.log("ATLAS_URL IS:", process.env.ATLAS_URL.substring(0, 30) + '...')
    connectDb()
    console.log("server started")
})

// Triggering nodemon restart to apply PORT=5000
