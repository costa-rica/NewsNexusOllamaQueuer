/**
 * Queue Manager for processing article analysis requests sequentially
 * Maximum queue size: 5 jobs
 * Processing: One job at a time to prevent Ollama resource exhaustion
 */

export interface QueueJob {
	id: string;
	title: string;
	abstract: string;
	status: "pending" | "processing" | "completed" | "failed";
	createdAt: Date;
	startedAt?: Date;
	completedAt?: Date;
	result?: {
		relevanceScore: number;
		usLocationScore: number;
		rawResponse: string;
	};
	error?: string;
}

class QueueManager {
	private queue: QueueJob[] = [];
	private readonly MAX_QUEUE_SIZE = 5;
	private isProcessing = false;
	private jobCounter = 0;

	/**
	 * Add a new job to the queue
	 * If queue is full, removes the oldest pending job
	 */
	addJob(title: string, abstract: string): QueueJob {
		// Generate unique job ID
		const jobId = `job_${Date.now()}_${++this.jobCounter}`;

		const newJob: QueueJob = {
			id: jobId,
			title,
			abstract,
			status: "pending",
			createdAt: new Date(),
		};

		// If queue is at max capacity, remove oldest pending job
		if (this.queue.length >= this.MAX_QUEUE_SIZE) {
			// Find the oldest pending job
			const oldestPendingIndex = this.queue.findIndex(
				(job) => job.status === "pending"
			);

			if (oldestPendingIndex !== -1) {
				const removed = this.queue.splice(oldestPendingIndex, 1);
				console.log(`Queue full: Removed oldest pending job ${removed[0].id}`);
			} else {
				// If no pending jobs, remove the oldest completed/failed job
				const oldestCompletedIndex = this.queue.findIndex(
					(job) => job.status === "completed" || job.status === "failed"
				);
				if (oldestCompletedIndex !== -1) {
					const removed = this.queue.splice(oldestCompletedIndex, 1);
					console.log(`Queue full: Removed oldest completed job ${removed[0].id}`);
				}
			}
		}

		this.queue.push(newJob);
		console.log(`Job ${jobId} added to queue`);

		// Start processing if not already processing
		this.processQueue();

		return newJob;
	}

	/**
	 * Get current queue status
	 */
	getQueueStatus(): {
		totalJobs: number;
		pending: number;
		processing: number;
		completed: number;
		failed: number;
		jobs: QueueJob[];
	} {
		const pending = this.queue.filter((j) => j.status === "pending").length;
		const processing = this.queue.filter((j) => j.status === "processing").length;
		const completed = this.queue.filter((j) => j.status === "completed").length;
		const failed = this.queue.filter((j) => j.status === "failed").length;

		return {
			totalJobs: this.queue.length,
			pending,
			processing,
			completed,
			failed,
			jobs: this.queue,
		};
	}

	/**
	 * Get a specific job by ID
	 */
	getJob(jobId: string): QueueJob | undefined {
		return this.queue.find((job) => job.id === jobId);
	}

	/**
	 * Process queue sequentially
	 */
	private async processQueue(): Promise<void> {
		// If already processing, return
		if (this.isProcessing) {
			return;
		}

		// Find next pending job
		const nextJob = this.queue.find((job) => job.status === "pending");

		if (!nextJob) {
			// No pending jobs
			return;
		}

		// Mark as processing
		this.isProcessing = true;
		nextJob.status = "processing";
		nextJob.startedAt = new Date();

		console.log(`Processing job ${nextJob.id}`);

		try {
			// Process the job
			const result = await this.processJob(nextJob);

			// Update job with result
			nextJob.status = "completed";
			nextJob.completedAt = new Date();
			nextJob.result = result;

			console.log(`Job ${nextJob.id} completed successfully`);
		} catch (error) {
			// Handle job failure
			nextJob.status = "failed";
			nextJob.completedAt = new Date();
			nextJob.error = error instanceof Error ? error.message : "Unknown error";

			console.error(`Job ${nextJob.id} failed:`, nextJob.error);
		} finally {
			// Mark as not processing
			this.isProcessing = false;

			// Process next job in queue (if any)
			setImmediate(() => this.processQueue());
		}
	}

	/**
	 * Process a single job by calling Ollama
	 */
	private async processJob(job: QueueJob): Promise<{
		relevanceScore: number;
		usLocationScore: number;
		rawResponse: string;
	}> {
		const { analyzeArticle } = await import("./ollamaService");
		return analyzeArticle(job.title, job.abstract);
	}

	/**
	 * Wait for a specific job to complete
	 * Used by the API endpoint to wait for results
	 */
	async waitForJobCompletion(jobId: string, timeoutMs: number = 300000): Promise<QueueJob> {
		const startTime = Date.now();

		return new Promise((resolve, reject) => {
			const checkInterval = setInterval(() => {
				const job = this.getJob(jobId);

				if (!job) {
					clearInterval(checkInterval);
					reject(new Error("Job not found"));
					return;
				}

				if (job.status === "completed" || job.status === "failed") {
					clearInterval(checkInterval);
					resolve(job);
					return;
				}

				// Check timeout
				if (Date.now() - startTime > timeoutMs) {
					clearInterval(checkInterval);
					reject(new Error("Job processing timeout"));
				}
			}, 500); // Check every 500ms
		});
	}
}

// Export singleton instance
export const queueManager = new QueueManager();
