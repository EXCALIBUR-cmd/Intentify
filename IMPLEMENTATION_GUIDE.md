# Implementation Guide - Visual Flow & Code

Complete visual guide showing how AI integration flows through your extension.

---

## Data Flow Diagram

```
USER INTERACTION
        ↓
┌─────────────────────────────────────────────────────────┐
│ React Component: App.jsx                                │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  State: { inputText, loading, responseData, error }    │
│                                                          │
│  User types "Best laptops under 80k"                    │
│  ↓                                                       │
│  Click Submit Button                                    │
│  ↓                                                       │
│  Call: handleSubmit()                                   │
│    ├─ setLoading(true)                                  │
│    ├─ setError(null)                                    │
│    ├─ setResponseData(null)  [clear old data]           │
│    └─ try { getAIResponse(trimmed) }                    │
│                                                          │
└─────────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────────┐
│ Service: src/services/ai.js                             │
│ Function: getAIResponse(userInput)                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ 1. Read API key from .env                               │
│    const apiKey = import.meta.env.VITE_OPENROUTER_...   │
│                                                          │
│ 2. Build request payload:                               │
│    {                                                    │
│      model: "meta-llama/llama-3.3-70b-instruct",       │
│      messages: [                                        │
│        { role: "system", content: SYSTEM_PROMPT },     │
│        { role: "user", content: "Best laptops..." }    │
│      ]                                                  │
│    }                                                    │
│                                                          │
│ 3. POST to OpenRouter API:                              │
│    fetch('https://openrouter.ai/api/v1/...')           │
│                                                          │
│ 4. Receive response (takes 2-5 seconds):               │
│    {                                                    │
│      choices: [{                                        │
│        message: {                                       │
│          content: "{\"summary\": \"...\", ...}"        │
│        }                                                │
│      }]                                                 │
│    }                                                    │
│                                                          │
│ 5. Extract text content                                │
│    responseText = data.choices[0].message.content      │
│                                                          │
└─────────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────────┐
│ Utility: src/utils/jsonExtractor.js                     │
│ Function: extractJSON(responseText)                     │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ Input: "{\"summary\": \"...\", \"results\": [...]}"     │
│        (might have markdown blocks or extra text)       │
│                                                          │
│ Process:                                                │
│  ├─ Remove ```json ... ``` blocks                       │
│  ├─ Find { } or [ ] in text                             │
│  └─ Parse JSON                                          │
│                                                          │
│ Output: JavaScript Object                              │
│  {                                                      │
│    summary: "string",                                   │
│    results: [{title, description}, ...],               │
│    sources: ["string", ...]                            │
│  }                                                      │
│                                                          │
│ Function: validateAIResponse(parsed)                    │
│  ├─ Check summary exists and is string                 │
│  ├─ Check results exists and is array                  │
│  ├─ Check each result has title & description          │
│  └─ Throw error if validation fails                    │
│                                                          │
└─────────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────────┐
│ Back to App.jsx: setResponseData(validatedData)         │
│                                                          │
│ Triggers React re-render:                               │
│  ├─ setLoading(false)  [hide spinner]                   │
│  ├─ setError(null)     [no error to show]               │
│  └─ setResponseData(data) [show results]               │
│                                                          │
└─────────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────────┐
│ React Components: Display Results                       │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ ResponsePanel.jsx                                       │
│  ├─ Display summary text                                │
│  ├─ Map results to ResultCard components                │
│  │   ├─ ResultCard 1: title + description              │
│  │   ├─ ResultCard 2: title + description              │
│  │   └─ ResultCard 3: title + description              │
│  └─ Display sources as pills/tags                       │
│                                                          │
│ Each card animates in with fadeUp + staggered delay    │
│                                                          │
└─────────────────────────────────────────────────────────┘
        ↓
   FINAL UI DISPLAYED
```

---

## Error Handling Flow

```
getAIResponse() may throw error:
        ‖
        ├─ "API key not found" → handleSubmit catches
        ├─ Network error → handleSubmit catches
        ├─ 401 Unauthorized → handleSubmit catches
        ├─ Invalid JSON → handleSubmit catches
        └─ Validation failed → handleSubmit catches
        ‖
    catch (err)
        ↓
    setError(err.message)      [Store error text]
    setResponseData(getFallbackResponse())  [Show fallback]
    setLoading(false)          [Stop spinner]
        ↓
    ErrorMessage.jsx renders:
    "⚠️ Something went wrong"
    "[Error details here]"
```

---

## Complete App.jsx (State Management)

```javascript
import { useState } from 'react';
import InputBox from './components/InputBox';
import Loader from './components/Loader';
import ResponsePanel from './components/ResponsePanel';
import ErrorMessage from './components/ErrorMessage';
import { getAIResponse, getFallbackResponse } from './services/ai';

function App() {
  // STATE MANAGEMENT
  const [inputText, setInputText] = useState('');        // What user typed
  const [loading, setLoading] = useState(false);         // API is processing
  const [responseData, setResponseData] = useState(null); // AI response
  const [error, setError] = useState(null);              // Error message

  // SUBMIT HANDLER
  const handleSubmit = async () => {
    // 1. Validate input
    const trimmed = inputText.trim();
    if (!trimmed) return;

    // 2. Reset state for fresh request
    setLoading(true);
    setError(null);
    setResponseData(null);

    // 3. Call API
    try {
      const response = await getAIResponse(trimmed);
      setResponseData(response);
      // Success - response will render in ResponsePanel
    } catch (err) {
      // Error - show error + fallback
      setError(err.message);
      setResponseData(getFallbackResponse(trimmed));
    } finally {
      // Always stop loading
      setLoading(false);
    }
  };

  // RENDER
  return (
    <main className="popup-shell">
      <section className="popup-panel">
        {/* Header */}
        <header className="space-y-2">
          <p className="font-display text-[11px] uppercase tracking-[0.22em] text-lime-300/75">
            Intentify Assistant
          </p>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Ask once. Get outcomes.
          </h1>
          <p className="text-sm text-slate-300/80">
            Type your intent and get a direct answer with curated options.
          </p>
        </header>

        {/* Input Box */}
        <InputBox
          value={inputText}
          onChange={setInputText}
          onSubmit={handleSubmit}
          disabled={loading}
        />

        {/* Error Message (if error exists) */}
        {error && <ErrorMessage message={error} />}

        {/* Loading or Response */}
        {loading ? (
          <Loader />
        ) : (
          <ResponsePanel response={responseData} />
        )}
      </section>
    </main>
  );
}

export default App;
```

---

## Step-by-Step Request Example

### Step 1: User Input
```
User types: "Best laptops under 80k"
User clicks Submit
```

### Step 2: Browser Memory State
```javascript
inputText = "Best laptops under 80k"
loading = true           [spinner shows]
responseData = null
error = null
```

### Step 3: API Request Payload
```javascript
const payload = {
  model: "meta-llama/llama-3.3-70b-instruct",
  messages: [
    {
      role: "system",
      content: "You are a helpful assistant... output ONLY valid JSON..."
    },
    {
      role: "user",
      content: "Best laptops under 80k"
    }
  ],
  temperature: 0.7,
  max_tokens: 1024,
  top_p: 0.9
}
```

### Step 4: HTTP Request
```
POST /api/v1/chat/completions HTTP/1.1
Host: openrouter.ai
Content-Type: application/json
Authorization: Bearer sk_...your_api_key...
HTTP-Referer: https://intentify.app
X-Title: Intentify Extension

[payload JSON body]
```

### Step 5: Wait 2-5 seconds...

### Step 6: API Response
```json
{
  "id": "gen-1234567890",
  "choices": [
    {
      "finish_reason": "stop",
      "message": {
        "role": "assistant",
        "content": "{\"summary\": \"Here are three balanced...\" \"results\": [{\"title\": \"Dell XPS 13\", \"description\": \"13-inch FHD...\"}, ...], \"sources\": [\"TechRadar\", ...]}"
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

### Step 7: Extract & Parse

```javascript
// Get the response text
responseText = "{\"summary\": \"...\", \"results\": [...], \"sources\": [...]}"

// Parse JSON
parsed = JSON.parse(responseText)

// Validate
validateAIResponse(parsed)  // ✅ Pass
```

### Step 8: Update State
```javascript
setLoading(false)
setResponseData({
  summary: "Here are three balanced...",
  results: [
    { title: "Dell XPS 13", description: "..." },
    { title: "ASUS VivoBook", description: "..." },
    { title: "Lenovo ThinkPad", description: "..." }
  ],
  sources: ["TechRadar", "NotebookCheck", "Laptop Mag"]
})
```

### Step 9: React Re-render

Components update and display:
```
INTENTIFY ASSISTANT
Ask once. Get outcomes.

[Input box with text still there]

SUMMARY
Here are three balanced laptop pick under 80k...

┌─────────────────────────┐
│ Dell XPS 13 (animates)  │
│ 13-inch FHD, Intel i5.. │
└─────────────────────────┘

┌─────────────────────────┐
│ ASUS VivoBook (animates)│
│ 14-inch FHD, AMD Ryzen..│
└─────────────────────────┘

┌─────────────────────────┐
│ Lenovo ThinkPad (animat)│
│ Business-grade build... │
└─────────────────────────┘

SOURCES
[TechRadar] [NotebookCheck] [Laptop Mag]
```

---

## Component Tree

```
App.jsx (manages state)
├─ Header (info + title)
├─ InputBox
│  └─ textarea (user input)
│  └─ button (submit)
├─ ErrorMessage (conditional)
│  └─ Shows only if error exists
├─ Loader (conditional)
│  └─ Shows while loading
└─ ResponsePanel
   ├─ Summary text
   ├─ ResultCard 1
   {"title": "...", "description": "..."}
   ├─ ResultCard 2
   ├─ ResultCard 3
   └─ Sources (pills)
```

---

## Key Design Patterns

### Pattern 1: Try-Catch Error Handling
```javascript
try {
  const response = await getAIResponse(input);
  setResponseData(response);
} catch (error) {
  setError(error.message);        // Show to user
  setResponseData(getFallback...); // Fallback UI
}
```

### Pattern 2: State Reset Before Request
```javascript
setLoading(true);
setError(null);        // Clear old error
setResponseData(null); // Clear old response
```

### Pattern 3: Conditional Rendering
```javascript
{error && <ErrorMessage message={error} />}
{loading ? <Loader /> : <ResponsePanel response={responsData} />}
```

### Pattern 4: Prop Drilling via State
```javascript
// App has data
// Pass to InputBox, Loader, ResponsePanel via props
<InputBox value={inputText} onChange={setInputText} onSubmit={handleSubmit} />
<ResponsePanel response={responseData} />
```

### Pattern 5: Async/Await with Finally
```javascript
try {
  await getAIResponse();
} catch (err) {
  handleError();
} finally {
  setLoading(false);  // ALWAYS run (even on error)
}
```

---

## Testing Each Component

### Test InputBox
```javascript
// Should accept user typed text
<InputBox value="test" onChange={setInput} />

// Should call onSubmit when button clicked
// Should call onSubmit on Enter key

// Should be disabled while loading
<InputBox disabled={true} />
```

### Test Loader
```javascript
// Should show while loading
{loading && <Loader />}

// Should animate (pulseSoft animation)
```

### Test ResponsePanel
```javascript
// Should show if response exists
{responseData && <ResponsePanel response={responseData} />}

// Should render summary, results, sources
// Should not show if response is null
```

### Test ErrorMessage
```javascript
// Should show only if error exists
{error && <ErrorMessage message={error} />}

// Should display error message
// Should have warning icon
```

### Test App (Integration)
```
1. Type query
2. Click submit
3. See loading spinner
4. Wait 2-5 seconds
5. See results
✅ All working!
```

---

## Performance Optimization Ideas

### Optimization 1: Memoization
```javascript
import { useMemo } from 'react';

const memoizedResults = useMemo(
  () => responseData?.results,
  [responseData]
);
```

### Optimization 2: Debounce Submit
```javascript
// Prevent accidental double-clicks
const [submitDisabled, setSubmitDisabled] = useState(false);

const handleSubmit = async () => {
  setSubmitDisabled(true);
  try {
    await getAIResponse(inputText);
  } finally {
    setTimeout(() => setSubmitDisabled(false), 1000);
  }
};
```

### Optimization 3: Response Caching
```javascript
const cache = new Map();

async function getAICached(input) {
  if (cache.has(input)) return cache.get(input);
  const result = await getAIResponse(input);
  cache.set(input, result);
  return result;
}
```

---

## File Dependencies

```
App.jsx
├─ imports InputBox (./components/InputBox)
├─ imports Loader (./components/Loader)
├─ imports ResponsePanel (./components/ResponsePanel)
├─ imports ErrorMessage (./components/ErrorMessage)
└─ imports { getAIResponse, getFallbackResponse } from ./services/ai

ResponsePanel.jsx
└─ imports ResultCard (./ResultCard)

ai.js
└─ imports { extractJSON, validateAIResponse } from ../utils/jsonExtractor

main.jsx
└─ imports App from ./App
```

---

## Environment Variable Flow

```
.env file (local, secret)
├─ VITE_OPENROUTER_API_KEY=sk_...actual_key...
│
↓ (Build time)
│
vite.config.js processes .env
│
↓ (Build generates dist/)
│
import.meta.env.VITE_OPENROUTER_API_KEY
│
↓ (Runtime, in ai.js)
│
const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
fetch(..., {
  headers: { 'Authorization': `Bearer ${apiKey}` }
})
```

---

## Summary: How It All Works

1. **User Interface** (React components)
   - Takes input
   - Shows loading
   - Displays results
   - Shows errors

2. **State Management** (App.jsx)
   - Tracks inputText, loading, responseData, error
   - Calls API on submit
   - Handles errors
   - Updates UI

3. **API Service** (ai.js)
   - Builds request payload
   - Calls OpenRouter
   - Returns parsed response
   - Throws errors

4. **Data Processing** (jsonExtractor.js)
   - Extracts JSON from text
   - Validates response structure
   - Ensures data integrity

5. **Styling** (Tailwind + CSS)
   - Dark theme
   - Animations
   - Responsive layout

**Result:** Clean, modular, production-ready architecture! 🎯

