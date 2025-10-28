import { Request, Response, NextFunction } from "express";

/**
 * Middleware to authenticate API requests using API_TOKEN and API_SECRET
 * Expects headers: x-api-token and x-api-secret
 */
export const authenticateAPI = (
	req: Request,
	res: Response,
	next: NextFunction
): void => {
	const apiToken = req.headers["x-api-token"];
	const apiSecret = req.headers["x-api-secret"];

	// Check if both credentials are provided
	if (!apiToken || !apiSecret) {
		res.status(401).json({
			error: "Unauthorized",
			message: "Missing API credentials. Required headers: x-api-token, x-api-secret",
		});
		return;
	}

	// Validate credentials against environment variables
	const validToken = process.env.API_TOKEN;
	const validSecret = process.env.API_SECRET;

	if (!validToken || !validSecret) {
		console.error("API_TOKEN or API_SECRET not configured in environment");
		res.status(500).json({
			error: "Server configuration error",
			message: "API credentials not configured",
		});
		return;
	}

	if (apiToken !== validToken || apiSecret !== validSecret) {
		res.status(401).json({
			error: "Unauthorized",
			message: "Invalid API credentials",
		});
		return;
	}

	// Authentication successful, proceed to next middleware/route
	next();
};
