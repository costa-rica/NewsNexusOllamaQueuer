# News Nexus Ollama Queuer

This is a TypeScript Express.js API project. This is my starter project for all Express.js API projects.

## Ollama
- start ollama from terminal: `brew services start ollama`
- stop ollama from terminal: `brew services stop ollama`
- check ollama status from terminal: `brew services info ollama`, `curl http://localhost:11434`

## Set up

1. mkdir TypeScriptExpressJsAPI02starter and `npm init -y`
2. Install Express and tooling

```bash
npm install express
npm install --save-dev typescript ts-node nodemon @types/node @types/express
```

3. Create a `tsconfig.json` file (run `npx tsc --init` or manually make the file in root directory)

Modify tsconfig.json

```json
{
	"compilerOptions": {
		"module": "CommonJS",
		"moduleResolution": "node",
		"esModuleInterop": true,
		"verbatimModuleSyntax": false,
		"outDir": "./dist",
		"rootDir": "./src"
	}
}
```

4. Make src/ and app.ts

```bash
mkdir src
touch src/app.ts
```

5. package.json scripts

```json
  "dev": "nodemon --watch src --exec ts-node src/app.ts",
  "build": "tsc",
  "start": "node dist/app.js"
```

6. Run

- `npm run dev` to start the development server
- `npm run build` to build the project, then `npm start` to start the production server

## Project Specification — NewsNexusOllamaQueuer

This project is an ExpressJS + TypeScript API designed to queue requests to a local Ollama model (`mistral:instruct`). It runs on a Mac mini with 8GB RAM and 250GB storage.

### Authentication

API authentication is enforced via an `API_TOKEN` and `API_SECRET` stored securely in a `.env` file. These credentials are validated by middleware on incoming requests to protect the API endpoints.

### Directory Structure Updates

- `src/routes/articles.ts` — defines the article-related API routes.
- `src/modules/verifyApiAuth.ts` — middleware module for API token and secret verification.
- `src/templates/context/` — contains prompt templates used to inject article title and abstract for Ollama requests.

### Queueing Behavior

To manage Ollama model usage, the API ensures only one message is sent to Ollama at a time. Incoming requests are queued and processed sequentially, preventing concurrent calls and ensuring orderly handling.

### Endpoint Specification

- **POST** `/articles/analyze-relevancy`

  Request body:

  ```json
  {
    "api_token": "<string>",
    "api_secret": "<string>",
    "article_title": "<string>",
    "article_abstract": "<string>"
  }
  ```

  The endpoint uses regex to inject the provided `article_title` and `article_abstract` into a context file prompt template, then sends this prompt to the local Ollama model.

  The response is formatted as:

  ```
  Relevance score: <<score>>
  United States score: <<score>>
  ```

  Both scores are on a 0–10 scale, where 0 indicates no relevance and 10 indicates very high relevance.

### Ollama Integration

Ollama runs locally on port 11434. The app interacts with it via HTTP POST requests to `/api/generate`, sending the constructed prompt and receiving the model's output.

To communicate with the Ollama API directly:

- Verify the Ollama service is running by sending a simple GET request:

  ```bash
  curl http://localhost:11434
  ```

- To generate a response from the model, send a POST request to the `/api/generate` endpoint with JSON specifying the model and prompt. For example:

  ```bash
  curl -X POST http://localhost:11434/api/generate \
    -H "Content-Type: application/json" \
    -d '{
      "model": "mistral:instruct",
      "prompt": "Your prompt text here"
    }'
  ```

- The model used is `mistral:instruct`.

- Any client (including Claude or other code) should POST to `http://localhost:11434/api/generate` with the header `Content-Type: application/json`, sending the JSON body with the model and prompt, and then parse the plain text response to extract the relevance scorßes.

### Base Project

This project builds on the `TypeScriptExpressJsAPI02starter` as its foundation, extending it with the described functionality for queued Ollama model interactions and secured API access.

## ecosystem file
```js
module.exports = {
	apps: [
		{
			name: "NewsNexusOllamaQueuer",
			script: "dist/server.js",
			cwd: "/Users/nick/Documents/NewsNexusOllamaQueuer/",
			log_date_format: "YYYY-MM-DD HH:mm Z",
			env: {
				NODE_ENV: "production",
				PORT: 8001, // The port the app will listen on
			},
		},
		// Add more apps here as needed
	],
};
```