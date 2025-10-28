# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NewsNexusOllamaQueuer is a TypeScript Express.js API that queues and processes article analysis requests to a local Ollama model (`mistral:instruct`). The API analyzes news articles for consumer product safety relevance and determines if events occurred in the United States.

**Hardware Context:** Runs on Mac mini with 8GB RAM and 250GB storage.

## Development Commands

```bash
# Development (with hot reload)
npm run dev

# Build TypeScript to JavaScript
npm run build

# Production (requires build first)
npm start
```

## Architecture

### Entry Points

- **src/app.ts**: Application configuration and initialization
  - Configures Express middleware (CORS, cookie-parser, morgan, JSON/urlencoded parsers)
  - IMPORTANT: Middleware configuration must be BEFORE routes registration
  - Runs startup functions (`verifyCheckDirectoryExists`)
  - Registers routes
  - Exports app instance for use by server.ts

- **src/server.ts**: Server startup and global error handling
  - Imports configured app from app.ts
  - Overrides console.log/console.error to prefix with APP_NAME from env
  - Sets up global error handlers (uncaughtException, unhandledRejection)
  - Starts Express server on PORT from env (default: 3000) bound to 0.0.0.0
  - Use this as the entry point when running with custom console logging and error handling

### Startup Functions (src/modules/onStartUp.ts)

- **verifyCheckDirectoryExists()**: Creates required directories from env variables (PATH_PROJECT_RESOURCES)

### Routes

Routes are registered in `app.ts`:
- `/` - Index router (src/routes/index.ts) - serves HTML template from src/templates/index.html

Routes use Express Router pattern and export default router instances.

### Modules

- **src/modules/common.ts**: Shared utilities
  - `checkBodyReturnMissing(body, keys)`: Validates request body fields, returns `{isValid, missingKeys}`

- **src/modules/onStartUp.ts**: Initialization functions run at startup

### Static Files and Templates

- **src/templates/index.html**: Main HTML page served by index route
- **src/templates/context/context_for_LLM.txt**: Prompt template for Ollama model
  - Contains consumer product safety keywords and instructions
  - Uses `<< article_title >>` and `<< article_abstract >>` placeholders for regex replacement
  - Expected response format: relevance score (0-10) and US location score (0-10)

After build, templates resolve to `dist/templates/` at runtime.

## Ollama Integration

### Local Ollama Service

- **Port:** 11434
- **Model:** mistral:instruct
- **Endpoint:** POST `http://localhost:11434/api/generate`
- **Request format:**
  ```json
  {
    "model": "mistral:instruct",
    "prompt": "Your prompt text here"
  }
  ```

### Queueing Behavior

The API implements sequential request processing to prevent concurrent calls to Ollama, ensuring only one message is sent at a time. This prevents resource exhaustion on the 8GB RAM Mac mini.

## API Authentication

Authentication is enforced via `API_TOKEN` and `API_SECRET` stored in `.env` file. These credentials are validated by middleware on incoming requests.

## Environment Variables

Required variables:
- `PORT`: Server port (default: 3000)
- `APP_NAME`: Application name for console logging (default: "NewsNexusOllamaQueuer")
- `PATH_PROJECT_RESOURCES`: Project resources directory path
- `API_TOKEN`: API authentication token
- `API_SECRET`: API authentication secret

## TypeScript Configuration

- Module system: CommonJS
- Output directory: `./dist`
- Source directory: `./src`
- ES Module interop enabled
- No verbatim module syntax

## Dependencies of Note

- **express**: v5.x (note: v5 has breaking changes from v4)
- **bcrypt**: Password hashing (imported in onStartUp.ts but not currently used)
- **dotenv**: Environment variable management (must be loaded first in app.ts)
- **jsonwebtoken**: JWT token generation (for future user authentication)
- **morgan**: HTTP request logger
- **cors**: CORS middleware with credentials support
- **cookie-parser**: Cookie parsing middleware

## Key Patterns

1. **Initialization Order**: dotenv.config() must run before any imports that use env variables
2. **Error Handling**: Global error handlers in server.ts catch uncaught exceptions/rejections with full stack traces
3. **Middleware Order**: All middleware (JSON parser, CORS, etc.) must be registered BEFORE routes in app.ts
4. **Route Registration**: Routes registered before server starts listening
5. **Path Resolution**: Use `path.resolve(__dirname, ...)` for file paths due to CommonJS output
6. **Sequential Processing**: Ollama requests must be queued and processed one at a time
