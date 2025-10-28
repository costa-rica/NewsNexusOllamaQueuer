import fs from "fs";
import path from "path";
import axios, { AxiosError } from "axios";

const OLLAMA_URL = "http://localhost:11434/api/generate";
const OLLAMA_MODEL = "mistral:instruct";

interface OllamaResponse {
	model: string;
	created_at: string;
	response: string;
	done: boolean;
}

/**
 * Analyzes an article using the local Ollama model
 * @param title Article title
 * @param abstract Article abstract
 * @returns Relevance and US location scores
 */
export async function analyzeArticle(
	title: string,
	abstract: string
): Promise<{
	relevanceScore: number;
	usLocationScore: number;
	rawResponse: string;
}> {
	// Load the prompt template
	const templatePath = path.resolve(
		__dirname,
		"../templates/context/context_for_LLM.txt"
	);

	let promptTemplate: string;

	try {
		promptTemplate = fs.readFileSync(templatePath, "utf-8");
	} catch (error) {
		throw new Error(`Failed to load prompt template: ${error}`);
	}

	// Replace placeholders with actual article data
	const prompt = promptTemplate
		.replace(/<< article_title >>/g, title)
		.replace(/<< article_abstract >>/g, abstract);

	console.log("Sending request to Ollama...");

	try {
		// Call Ollama API
		const response = await axios.post<OllamaResponse>(
			OLLAMA_URL,
			{
				model: OLLAMA_MODEL,
				prompt: prompt,
				stream: false, // Get complete response at once
			},
			{
				timeout: 120000, // 2 minute timeout for Ollama response
			}
		);

		// Extract the generated text from Ollama response
		const generatedText = response.data.response;

		console.log("Ollama raw response:", generatedText);

		// Parse the scores from the response
		const scores = parseScores(generatedText);

		return {
			relevanceScore: scores.relevanceScore,
			usLocationScore: scores.usLocationScore,
			rawResponse: generatedText,
		};
	} catch (error) {
		if (error instanceof AxiosError) {
			if (error.code === "ECONNREFUSED") {
				throw new Error(
					"Cannot connect to Ollama service. Ensure Ollama is running on port 11434"
				);
			}
			throw new Error(`Ollama API error: ${error.message}`);
		}
		throw error;
	}
}

/**
 * Parse relevance and US location scores from Ollama response
 * Expected format:
 * Relevance score: <number>
 * United States score: <number>
 */
function parseScores(response: string): {
	relevanceScore: number;
	usLocationScore: number;
} {
	// Try to extract scores using regex
	const relevanceMatch = response.match(/Relevance score:\s*(\d+)/i);
	const usLocationMatch = response.match(/United States score:\s*(\d+)/i);

	if (!relevanceMatch || !usLocationMatch) {
		throw new Error(
			`Failed to parse scores from Ollama response. Expected format not found. Response: ${response}`
		);
	}

	const relevanceScore = parseInt(relevanceMatch[1], 10);
	const usLocationScore = parseInt(usLocationMatch[1], 10);

	// Validate scores are in range 0-10
	if (
		isNaN(relevanceScore) ||
		isNaN(usLocationScore) ||
		relevanceScore < 0 ||
		relevanceScore > 10 ||
		usLocationScore < 0 ||
		usLocationScore > 10
	) {
		throw new Error(
			`Invalid scores extracted. Relevance: ${relevanceScore}, US Location: ${usLocationScore}`
		);
	}

	return { relevanceScore, usLocationScore };
}
