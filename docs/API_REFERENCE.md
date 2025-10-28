# API Reference

NewsNexusOllamaQueuer API Documentation

## Base URL

```
http://localhost:3000
```

## Authentication

All API endpoints (except `/`) require authentication using API token and secret.

### Authentication Headers

```
x-api-token: <your-api-token>
x-api-secret: <your-api-secret>
```

These values are configured in the `.env` file:
- `API_TOKEN`
- `API_SECRET`

### Authentication Errors

**401 Unauthorized - Missing Credentials**
```json
{
  "error": "Unauthorized",
  "message": "Missing API credentials. Required headers: x-api-token, x-api-secret"
}
```

**401 Unauthorized - Invalid Credentials**
```json
{
  "error": "Unauthorized",
  "message": "Invalid API credentials"
}
```

---

## Endpoints

### 1. Health Check (Ping)

Simple health check endpoint to verify the API is running.

**Endpoint:** `GET /ping`

**Authentication:** Not required

#### Request

No request body or parameters required.

#### Success Response

**Status Code:** `200 OK`

```
pong - from NewsNexusOllamaQueuer
```

#### Example Usage

```bash
curl http://localhost:3000/ping
```

---

### 2. Analyze Article Relevancy

Analyzes a news article to determine its relevance to consumer product safety and whether the event occurred in the United States.

**Endpoint:** `POST /articles/analyze-relevancy`

**Authentication:** Required

**Request Timeout:** 5 minutes (300 seconds)

#### Request Body

```json
{
  "title": "Consumer product recall announced for defective toasters",
  "abstract": "The Consumer Product Safety Commission announced a recall of 50,000 toasters due to fire hazard in California."
}
```

**Required Fields:**
- `title` (string): The article title - cannot be empty
- `abstract` (string): The article abstract/summary - cannot be empty

#### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "jobId": "job_1730000000000_1",
  "analysis": {
    "relevanceScore": 10,
    "usLocationScore": 10,
    "rawResponse": "Relevance score: 10\nUnited States score: 10"
  },
  "timing": {
    "createdAt": "2025-10-27T12:00:00.000Z",
    "startedAt": "2025-10-27T12:00:01.000Z",
    "completedAt": "2025-10-27T12:00:45.000Z"
  }
}
```

**Response Fields:**
- `success` (boolean): Whether the analysis completed successfully
- `jobId` (string): Unique identifier for this analysis job
- `analysis` (object): Analysis results
  - `relevanceScore` (number): Relevance to consumer product safety (0-10)
    - 0 = not relevant
    - 5 = unsure
    - 10 = highly relevant
  - `usLocationScore` (number): Likelihood event occurred in the United States (0-10)
    - 0 = not in the United States
    - 5 = unsure
    - 10 = certainly in the United States
  - `rawResponse` (string): Full response from the Ollama model
- `timing` (object): Timestamps for job processing
  - `createdAt` (string): When job was added to queue
  - `startedAt` (string): When Ollama processing began
  - `completedAt` (string): When analysis completed

#### Error Responses

**400 Bad Request - Missing Fields**
```json
{
  "error": "Bad Request",
  "message": "Missing required fields",
  "missingFields": ["abstract"]
}
```

**400 Bad Request - Invalid Field Types**
```json
{
  "error": "Bad Request",
  "message": "Fields 'title' and 'abstract' must be strings"
}
```

**400 Bad Request - Empty Fields**
```json
{
  "error": "Bad Request",
  "message": "Fields 'title' and 'abstract' cannot be empty"
}
```

**500 Internal Server Error - Analysis Failed**
```json
{
  "error": "Analysis Failed",
  "message": "Cannot connect to Ollama service. Ensure Ollama is running on port 11434",
  "jobId": "job_1730000000000_1"
}
```

**504 Gateway Timeout**
```json
{
  "error": "Request Timeout",
  "message": "Analysis request timed out after 5 minutes"
}
```

#### Example Usage

```bash
curl -X POST http://localhost:3000/articles/analyze-relevancy \
  -H "Content-Type: application/json" \
  -H "x-api-token: your-token-here" \
  -H "x-api-secret: your-secret-here" \
  -d '{
    "title": "Toy Recall Due to Choking Hazard",
    "abstract": "A major toy manufacturer recalled 100,000 units of a popular childrens toy sold in the United States after reports of choking incidents."
  }'
```

#### Notes

- The API processes requests sequentially to prevent Ollama resource exhaustion
- Maximum queue size is 5 jobs. When the queue is full, the oldest pending job is removed
- Each request waits for its analysis to complete before returning
- Extended timeout of 5 minutes allows for Ollama model processing time

---

### 3. Get Queue Status

Returns the current status of the analysis job queue, including all pending, processing, completed, and failed jobs.

**Endpoint:** `GET /queue-status/`

**Authentication:** Required

#### Request

No request body required.

#### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "queue": {
    "maxSize": 5,
    "currentSize": 3,
    "counts": {
      "pending": 1,
      "processing": 1,
      "completed": 1,
      "failed": 0
    },
    "jobs": [
      {
        "id": "job_1730000000000_1",
        "status": "completed",
        "title": "Toy Recall Due to Choking Hazard",
        "createdAt": "2025-10-27T12:00:00.000Z",
        "startedAt": "2025-10-27T12:00:01.000Z",
        "completedAt": "2025-10-27T12:00:45.000Z",
        "result": {
          "relevanceScore": 10,
          "usLocationScore": 10
        }
      },
      {
        "id": "job_1730000000100_2",
        "status": "processing",
        "title": "Kitchen Appliance Fire Incident",
        "createdAt": "2025-10-27T12:01:00.000Z",
        "startedAt": "2025-10-27T12:01:30.000Z"
      },
      {
        "id": "job_1730000000200_3",
        "status": "pending",
        "title": "Sports Equipment Injury Report",
        "createdAt": "2025-10-27T12:02:00.000Z"
      }
    ]
  }
}
```

**Response Fields:**
- `success` (boolean): Whether the request was successful
- `queue` (object): Queue information
  - `maxSize` (number): Maximum queue capacity (always 5)
  - `currentSize` (number): Current number of jobs in queue
  - `counts` (object): Job count by status
    - `pending` (number): Jobs waiting to be processed
    - `processing` (number): Jobs currently being analyzed (max 1)
    - `completed` (number): Successfully completed jobs
    - `failed` (number): Failed jobs
  - `jobs` (array): List of all jobs in the queue
    - `id` (string): Job identifier
    - `status` (string): Job status - `pending`, `processing`, `completed`, or `failed`
    - `title` (string): Article title
    - `createdAt` (string): When job was added to queue
    - `startedAt` (string, optional): When processing began
    - `completedAt` (string, optional): When processing finished
    - `result` (object, optional): Analysis results (only for completed jobs)
      - `relevanceScore` (number): 0-10
      - `usLocationScore` (number): 0-10
    - `error` (string, optional): Error message (only for failed jobs)

#### Error Responses

**500 Internal Server Error**
```json
{
  "error": "Internal Server Error",
  "message": "Error message here"
}
```

#### Example Usage

```bash
curl -X GET http://localhost:3000/queue-status/ \
  -H "x-api-token: your-token-here" \
  -H "x-api-secret: your-secret-here"
```

#### Notes

- The queue is in-memory and will be cleared when the server restarts
- Jobs are processed sequentially (one at a time) to prevent resource exhaustion
- Completed and failed jobs remain in the queue until removed by the size limit
- When the queue reaches 5 jobs, the oldest pending/completed job is automatically removed

---

## Queue Behavior

### Sequential Processing

The API ensures only one job is processed at a time to prevent overwhelming the Ollama service on limited hardware (Mac mini with 8GB RAM).

### Queue Size Management

- **Maximum Size:** 5 jobs
- **Overflow Behavior:** When a new job is added to a full queue:
  1. First, attempts to remove the oldest pending job
  2. If no pending jobs exist, removes the oldest completed/failed job
- Jobs are stored in memory and lost on server restart

### Job Lifecycle

1. **Created:** Job is added to the queue with status `pending`
2. **Processing:** Job is sent to Ollama with status `processing`
3. **Completed:** Job finishes successfully with status `completed` and results
4. **Failed:** Job encounters an error with status `failed` and error message

---

## Common Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 400 | Bad Request - Invalid or missing parameters |
| 401 | Unauthorized - Invalid or missing authentication |
| 500 | Internal Server Error - Server-side error (e.g., Ollama connection failed) |
| 504 | Gateway Timeout - Request exceeded 5-minute timeout |

---

## Environment Variables

Required configuration in `.env`:

```env
PORT=3000
APP_NAME=NewsNexusOllamaQueuer
API_TOKEN=your-secure-token-here
API_SECRET=your-secure-secret-here
PATH_PROJECT_RESOURCES=./resources
```

---

## Ollama Configuration

The API connects to a local Ollama instance:

- **URL:** `http://localhost:11434/api/generate`
- **Model:** `mistral:instruct`
- **Timeout:** 2 minutes per request

Ensure Ollama is running before starting the API:

```bash
# Check if Ollama is running
curl http://localhost:11434/api/generate

# If not running, start Ollama
ollama serve
```
