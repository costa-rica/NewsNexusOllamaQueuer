import express, { Request, Response } from "express";
import { authenticateAPI } from "../middleware/auth";
import { queueManager } from "../services/queueManager";

const router = express.Router();

/**
 * GET /queue-status/
 * Returns the current status of the job queue
 *
 * Headers:
 *   - x-api-token: API token for authentication
 *   - x-api-secret: API secret for authentication
 */
router.get("/", authenticateAPI, (req: Request, res: Response): void => {
	try {
		const status = queueManager.getQueueStatus();

		res.status(200).json({
			success: true,
			queue: {
				maxSize: 5,
				currentSize: status.totalJobs,
				counts: {
					pending: status.pending,
					processing: status.processing,
					completed: status.completed,
					failed: status.failed,
				},
				jobs: status.jobs.map((job) => ({
					id: job.id,
					status: job.status,
					title: job.title,
					createdAt: job.createdAt,
					startedAt: job.startedAt,
					completedAt: job.completedAt,
					result: job.result
						? {
								relevanceScore: job.result.relevanceScore,
								usLocationScore: job.result.usLocationScore,
						  }
						: undefined,
					error: job.error,
				})),
			},
		});
	} catch (error) {
		console.error("Error fetching queue status:", error);

		res.status(500).json({
			error: "Internal Server Error",
			message: error instanceof Error ? error.message : "Unknown error",
		});
	}
});

export default router;
