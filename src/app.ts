import dotenv from "dotenv";
dotenv.config();
import express from "express";

const app = express();
import path from "path";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import cors from "cors";


// Import onStartUp functions
import {
	verifyCheckDirectoryExists,

} from "./modules/onStartUp";

import indexRouter from "./routes/index";
import articlesRouter from "./routes/articles";
import queueStatusRouter from "./routes/queueStatus";

// Verify and create necessary directories first
verifyCheckDirectoryExists();
// Middleware configuration (must be BEFORE routes)
app.use(express.json()); // Parse JSON request bodies
app.use(express.urlencoded({ extended: false })); // Parse URL-encoded bodies
app.use(cookieParser()); // Parse cookies
app.use(morgan("dev")); // HTTP request logging

// CORS configuration (must be BEFORE routes)
app.use(
	cors({
		credentials: true,
		exposedHeaders: ["Content-Disposition"], // <-- this line is key
	})
);

// Register routes
app.use("/", indexRouter);
app.use("/articles", articlesRouter);
app.use("/queue-status", queueStatusRouter);



// Export the app for server.ts to use
export default app;
