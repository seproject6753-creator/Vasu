import e from "express" ;
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import router from "./routes.js";
dotenv.config();

const app = e();
const PORT = process.env.PORT || 5000;
// Apply middleware before routes so request bodies are parsed and CORS is enabled
app.use(cors());
app.use(e.json({ limit: "30mb", extended: true }));
app.use("/api", router);
await mongoose.connect(process.env.MONGO_URL)
.then(() => app.listen(PORT, () => console.log(`Server running on port: http://localhost:${PORT}`)))
.catch((error) => console.log(error.message));