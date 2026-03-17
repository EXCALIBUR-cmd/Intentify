# API Integration Documentation

Complete technical reference for the AI integration.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│           Chrome Extension Popup UI (React)             │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  App.jsx (State Management)                             │
│  ├── inputText (useState)                               │
│  ├── loading (useState)                                 │
│  ├── responseData (useState)                            │
│  ├── error (useState)                                   │
│  └── handleSubmit() → calls getAIResponse()             │
│                                                          │
├─────────────────────────────────────────────────────────┤
│           Services Layer (API Calls)                    │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  src/services/ai.js                                     │
│  ├── getAIResponse(userInput)                           │
│  │   └── Fetch POST to OpenRouter                       │
│  └── getFallbackResponse(userInput)                     │
│      └── Returns error response                         │
│                                                          │
├─────────────────────────────────────────────────────────┤
│           Utils Layer (Data Processing)                 │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  src/utils/jsonExtractor.js                            │
│  ├── extractJSON(text) → Extract from markdown/text    │
│  └── validateAIResponse(data) → Validate structure     │
│                                                          │
├─────────────────────────────────────────────────────────┤
│           OpenRouter API                                │
├─────────────────────────────────────────────────────────┤
│  https://openrouter.ai/api/v1/chat/completions         │
│  └── Returns structured JSON response                   │
└─────────────────────────────────────────────────────────┘
```

---

## File: `src/services/ai.js`

### Function: `getAIResponse(userInput)`

**Purpose:** Call OpenRouter API and return structured AI response

**Parameters:**
- `userInput` (string) - User's intent/question

**Returns:** Promise<Object>
```javascript
{
  summary: "string - brief explanation",
  results: [
    { title: "string", description: "string" },
    { title: "string", description: "string" },
    ...
  ],
  sources: ["string", "string", ...]
}
```

**Throws:** Error with descriptive message

**Implementation Details:**

```javascript
// 1. Get API key from environment
const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;

// 2. Build request payload
const payload = {
  model: 'meta-llama/llama-3.3-70b-instruct',  // Llama model
  messages: [
    { role: 'system', content: SYSTEM_PROMPT },  // AI behavior
    { role: 'user', content: userInput }         // User input
  ],
  temperature: 0.7,      // Creativity (0=deterministic, 1=creative)
  max_tokens: 1024,      // Max response length
  top_p: 0.9            // Nucleus sampling
};

// 3. Fetch from OpenRouter
await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
    'HTTP-Referer': 'https://intentify.app',
    'X-Title': 'Intentify Extension'
  },
  body: JSON.stringify(payload)
});

// 4. Extract response text
const responseText = data?.choices?.[0]?.message?.content;

// 5. Parse and validate JSON
const parsed = extractJSON(responseText);
validateAIResponse(parsed);

// 6. Return structured data
return parsed;
```

### Constant: `SYSTEM_PROMPT`

Instructs AI to return **only** valid JSON with no markdown or extra text.

```
You are a helpful assistant that understands user intent and provides structured responses.

Your ONLY output format is valid JSON (nothing else). Do NOT include markdown, backticks, explanations, or any extra text.

Response structure:
{
  "summary": "A brief 1-2 sentence explanation...",
  "results": [
    {
      "title": "Option title",
      "description": "Brief description of this option"
    }
  ],
  "sources": ["Source 1", "Source 2"]
}

Rules:
1. ALWAYS output valid JSON only
2. Include 2-4 result objects in the "results" array
3. Include 1-3 source names relevant to your answer
4. If you cannot parse the intent, still return valid JSON with a helpful explanation
5. Never include markdown, code blocks, or extra text outside the JSON

If your response is not valid JSON, you have failed. Regenerate until the output is ONLY valid JSON.
```

### Function: `getFallbackResponse(userInput)`

**Purpose:** Return a fallback response when API fails

**Parameters:**
- `userInput` (string) - Original user input

**Returns:** Object (same structure as `getAIResponse`)

```javascript
{
  summary: `I couldn't process your request "${userInput}" due to a temporary issue...`,
  results: [
    {
      title: "Connection Error",
      description: "Unable to reach the AI service. Verify your OpenRouter API key..."
    }
  ],
  sources: ["Error Log"]
}
```

**Usage:**
```javascript
try {
  const response = await getAIResponse(userInput);
} catch (error) {
  // Show error, then use fallback for UI display
  setError(error.message);
  setResponseData(getFallbackResponse(userInput));
}
```

---

## File: `src/utils/jsonExtractor.js`

### Function: `extractJSON(text)`

**Purpose:** Safely extract JSON from text that might contain markdown or extra content

**Parameters:**
- `text` (string) - Raw response text from AI

**Returns:** Object (parsed JSON)

**Throws:** Error if JSON cannot be extracted or parsed

**Handles:**
1. **Markdown code blocks** - ` ```json ... ``` ` or ` ``` ... ``` `
2. **JSON inside text** - Extracts `{...}` or `[...]` from surrounding text
3. **Parsing errors** - Throws descriptive error message

**Examples:**

```javascript
// Case 1: Markdown JSON block
const text1 = `
Sure, here's the information:

\`\`\`json
{
  "summary": "...",
  "results": [...]
}
\`\`\`
`;
extractJSON(text1); // ✅ Works

// Case 2: Pure JSON
const text2 = '{"summary": "...", "results": [...]}';
extractJSON(text2); // ✅ Works

// Case 3: JSON with extra text
const text3 = 'Here is the result: {"summary": "...", "results": [...]}';
extractJSON(text3); // ✅ Works

// Case 4: Invalid - should throw
extractJSON('This is not JSON');  // ❌ Throws error
```

### Function: `validateAIResponse(data)`

**Purpose:** Ensure parsed response has required fields with correct types

**Parameters:**
- `data` (Object) - Parsed JSON response

**Returns:** `true` if valid

**Throws:** Error if validation fails

**Validates:**
- `summary` - must be non-empty string
- `results` - must be array
- Each result must have:
  - `title` - string
  - `description` - string
- `sources` - must be array of strings

**Example:**

```javascript
const response = {
  summary: "Here are three laptops...",
  results: [
    { title: "Dell XPS 13", description: "...specs..." },
    { title: "ASUS VivoBook", description: "...specs..." },
    { title: "Lenovo ThinkPad", description: "...specs..." }
  ],
  sources: ["TechRadar", "NotebookCheck"]
};

validateAIResponse(response); // ✅ Returns true
```

---

## Integration in `src/App.jsx`

### State Setup

```javascript
const [inputText, setInputText] = useState('');        // User input
const [loading, setLoading] = useState(false);         // API loading state
const [responseData, setResponseData] = useState(null); // API response
const [error, setError] = useState(null);              // Error message
```

### Submit Handler

```javascript
const handleSubmit = async () => {
  const trimmed = inputText.trim();
  if (!trimmed) return; // Don't submit empty input

  // Reset state
  setLoading(true);
  setError(null);
  setResponseData(null);

  try {
    // Call API
    const response = await getAIResponse(trimmed);
    setResponseData(response); // Show response
  } catch (err) {
    // On error: show error + fallback response
    setError(err.message);
    setResponseData(getFallbackResponse(trimmed));
  } finally {
    setLoading(false); // Stop loading indicator
  }
};
```

---

## OpenRouter API Details

### Endpoint
```
POST https://api.groq.com/openai/v1/chat/completions
```

### Request Headers
```javascript
{
  'Content-Type': 'application/json',
  'Authorization': 'Bearer YOUR_GROQ_API_KEY'
}
```

### Request Body
```javascript
{
  "model": "mixtral-8x7b-32768",
  "messages": [
    {
      "role": "system",
      "content": "You are a helpful assistant that returns JSON..."
    },
    {
      "role": "user",
      "content": "User's question or intent"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 1024,
  "top_p": 0.9
}
```

### Response Format
```javascript
{
  "id": "gen-1234567890",
  "choices": [
    {
      "finish_reason": "stop",
      "message": {
        "role": "assistant",
        "content": "{\"summary\": \"...\", \"results\": [...], \"sources\": [...]}"
      }
    }
  ],
  "usage": {
    "prompt_tokens": 156,
    "completion_tokens": 234,
    "total_tokens": 390
  }
}
```

### Extract Response
```javascript
const responseText = data?.choices?.[0]?.message?.content;
// Example: '{"summary": "...", "results": [...], "sources": [...]}'
```

---

## Error Handling Flow

```
User Input
    ↓
handleSubmit()
    ↓
  TRY
    ├─→ getAIResponse(input)
    │    ├─→ Fetch request
    │    │    ├─→ Network error → Throw
    │    │    ├─→ API error (4xx/5xx) → Throw
    │    │    └─→ Success → Extract response
    │    ├─→ extractJSON() → Throw if invalid
    │    └─→ validateAIResponse() → Throw if missing fields
    │
  CATCH err
    ├─→ setError(err.message)
    └─→ setResponseData(getFallbackResponse())
    │
  FINALLY
    └─→ setLoading(false)
    
Display
    ├─→ If error: Show ErrorMessage component
    └─→ If success: Show ResponsePanel with results
```

### Error Messages Seen by User

```
OpenRouter API key not found. Add VITE_OPENROUTER_API_KEY to .env file.
```
→ Missing API key environment variable

```
AI API Error: 401 Unauthorized
```
→ Invalid or expired API key

```
AI API Error: Failed to fetch
```
→ Network error or CORS issue

```
AI API Error: Failed to parse JSON
```
→ AI response was not valid JSON (despite prompt)

```
AI API Error: Response must include "summary" as a string
```
→ Response missing required field

---

## Performance Characteristics

| Metric | Value | Note |
|--------|-------|------|
| **API Response Time** | 2-7 sec | Depends on internet, API load |
| **JSON Parsing** | <50ms | Client-side, instant |
| **UI Update** | <100ms | React re-render |
| **Total User Wait** | 2-8 sec | Includes API + parsing |
| **Max Response Tokens** | 1024 | ~300-400 words |
| **Typical Response Size** | 2-5 KB | Structured JSON |

---

## Debugging Tips

### 1. Check API Key
```javascript
console.log(import.meta.env.VITE_OPENROUTER_API_KEY);
```

### 2. Log API Response
```javascript
const response = await fetch(...);
const data = await response.json();
console.log('API Response:', data);
```

### 3. Test JSON Extraction
```javascript
import { extractJSON } from './utils/jsonExtractor';
const json = extractJSON(apiResponse.choices[0].message.content);
console.log('Extracted:', json);
```

### 4. Monitor Network
```
F12 → Network tab → Search "openrouter" → Click request
→ View Headers, Request, Response tabs
```

### 5. Check Extension Console
```
F12 → Console tab → Look for errors/warnings from fetch
```

---

## Security Considerations

⚠️ **Current Limitation:** API key is in browser environment variable

**Risk:** If extension is reverse-engineered, key could be exposed

**Solution (For Production):**
1. Move API calls to backend server
2. Backend securely stores API key
3. Backend authenticates user requests
4. Frontend calls your backend, not OpenRouter directly

**Example Backend Flow:**
```
Frontend → POST /api/query → Backend → OpenRouter API
Frontend ← Response JSON ← Backend
```

---

## Rate Limits

OpenRouter free tier:
- **Requests per minute:** ~10-20
- **Daily limit:** May apply
- **Token limit:** Varies by plan

If hitting limits:
- Add exponential backoff retry
- Cache previous responses
- Upgrade to paid plan

---

## Testing the API

### Test with cURL (in terminal)

```bash
curl -X POST https://api.groq.com/openai/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_GROQ_KEY" \
  -d '{
    "model": "mixtral-8x7b-32768",
    "messages": [
      {"role": "user", "content": "What is React?"}
    ]
  }'
```

### Test Locally (Node.js)

```javascript
// test-api.js
const apiKey = process.env.GROQ_API_KEY;

const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  },
  body: JSON.stringify({
    model: 'mixtral-8x7b-32768',
    messages: [{ role: 'user', content: 'Hello' }]
  })
});

const data = await response.json();
console.log(data.choices[0].message.content);
```

---

## Next Steps

1. ✅ **Test basic queries** - "What is React?"
2. ✅ **Test complex queries** - "Best laptops under 80k"
3. ✅ **Test error handling** - Invalid API key, network offline
4. ⬜ **Add caching** - Store responses for same query
5. ⬜ **Move to backend** - For production security
6. ⬜ **Add authentication** - User account management
7. ⬜ **Support multiple models** - GPT-4, Claude, etc.

---

**Status:** Production Ready
**Last Updated:** March 17, 2026
