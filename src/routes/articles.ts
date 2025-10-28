import express, { Request, Response } from "express";
import { authenticateAPI } from "../middleware/auth";
import { queueManager } from "../services/queueManager";
import { checkBodyReturnMissing } from "../modules/common";

const router = express.Router();

/**
 * POST /articles/analyze-relevancy
 * Analyzes an article for consumer product safety relevance and US location
 *
 * Body:
 *   - title: string (required)
 *   - abstract: string (required)
 *
 * Headers:
 *   - x-api-token: API token for authentication
 *   - x-api-secret: API secret for authentication
 */
router.post(
	"/analyze-relevancy",
	authenticateAPI,
	async (req: Request, res: Response): Promise<void> => {
		// Validate request body
		const validation = checkBodyReturnMissing(req.body, ["title", "abstract"]);

		if (!validation.isValid) {
			res.status(400).json({
				error: "Bad Request",
				message: "Missing required fields",
				missingFields: validation.missingKeys,
			});
			return;
		}

		const { title, abstract } = req.body;

		// Validate field types
		if (typeof title !== "string" || typeof abstract !== "string") {
			res.status(400).json({
				error: "Bad Request",
				message: "Fields 'title' and 'abstract' must be strings",
			});
			return;
		}

		// Validate non-empty
		if (title.trim() === "" || abstract.trim() === "") {
			res.status(400).json({
				error: "Bad Request",
				message: "Fields 'title' and 'abstract' cannot be empty",
			});
			return;
		}

		try {
			// Add job to queue
			const job = queueManager.addJob(title, abstract);

			console.log(`Waiting for job ${job.id} to complete...`);

			// Wait for job to complete (5 minute timeout)
			const completedJob = await queueManager.waitForJobCompletion(
				job.id,
				300000
			);

			// Check job status
			if (completedJob.status === "failed") {
				res.status(500).json({
					error: "Analysis Failed",
					message: completedJob.error || "Unknown error during analysis",
					jobId: job.id,
				});
				return;
			}

			// Return successful result
			res.status(200).json({
				success: true,
				jobId: job.id,
				analysis: {
					relevanceScore: completedJob.result?.relevanceScore,
					usLocationScore: completedJob.result?.usLocationScore,
					rawResponse: completedJob.result?.rawResponse,
				},
				timing: {
					createdAt: completedJob.createdAt,
					startedAt: completedJob.startedAt,
					completedAt: completedJob.completedAt,
				},
			});
		} catch (error) {
			console.error("Error processing article analysis:", error);

			if (error instanceof Error && error.message.includes("timeout")) {
				res.status(504).json({
					error: "Request Timeout",
					message: "Analysis request timed out after 5 minutes",
				});
				return;
			}

			res.status(500).json({
				error: "Internal Server Error",
				message: error instanceof Error ? error.message : "Unknown error",
			});
		}
	}
);

export default router;
