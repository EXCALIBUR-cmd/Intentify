# Quick Start Guide - AI Integration

Follow these steps to get the AI-powered extension running in 5 minutes.

## Step 1: Get Your API Key (1 min)

1. Go to **[Groq Console](https://console.groq.com)**
2. Click **Sign Up** (free account - includes free API credits)
3. Go to **[API Keys](https://console.groq.com/keys)**
4. Click **Create API Key**
5. Copy the key (starts with `gsk_...`)

## Step 2: Setup Environment Variable (1 min)

Create a `.env` file in `c:\Intentify\`:

```bash
VITE_GROQ_API_KEY=gsk_your_actual_key_here
```

**✅ Don't commit this file!** It's in `.gitignore`.

## Step 3: Build (1 min)

```bash
cd c:\Intentify
npm run build
```

You'll see output like:
```
✓ 38 modules transformed.
✓ built in 1.65s
```

## Step 4: Load in Chrome (2 min)

1. Open **Chrome**
2. Go to `chrome://extensions/`
3. Toggle **Developer mode** (top-right)
4. Click **Load unpacked**
5. Select folder: `c:\Intentify\dist`
6. ✅ Done!

## Step 5: Test It

1. Click the extension icon (puzzle piece)
2. Type: **"Best laptops under 80k"**
3. Click **Submit**
4. Wait 2-5 seconds...
5. See AI response with 3 laptop suggestions!

---

## Common Issues

### Error: "API key not found"
- ✅ Create `.env` file with your key
- ✅ Run `npm run build` again
- ✅ Reload extension in Chrome

### Empty response
- ✅ Check API key is valid in Groq console
- ✅ Verify internet connection
- ✅ Check Console (F12) for error details

### Extension doesn't appear
- ✅ Run `npm run build`
- ✅ Verify `dist/` folder exists
- ✅ Hard refresh Chrome (Ctrl+Shift+R)

---

## How the API Works

```
User types: "Best laptops under 80k"
     ↓
Click Submit
     ↓
Send to Groq Cloud API (via fetch)
     ↓
Mixtral 8x7b or Llama AI processes it (lightning fast!)
     ↓
Returns: {summary: "...", results: [...], sources: [...]}
     ↓
Display in UI with smooth animations
```

---

## File Changes from UI-Only Version

**New Files:**
- `src/services/ai.js` - API integration
- `src/utils/jsonExtractor.js` - Safe JSON parsing
- `src/components/ErrorMessage.jsx` - Error display
- `.env.example` - Template for API key
- `README.md` - Full documentation

**Modified Files:**
- `src/App.jsx` - Removed mock data, added real API calls
- `.gitignore` - Added `.env` to prevent key leaks

---

## Code Examples

### Simple API Call
```javascript
import { getAIResponse } from './services/ai';

const response = await getAIResponse('Your question here');
console.log(response.summary);  // Short explanation
console.log(response.results);  // Array of 2-4 options
console.log(response.sources);  // Array of source names
```

### Error Handling
```javascript
try {
  const response = await getAIResponse(input);
  setResponseData(response);
} catch (error) {
  console.error('API Error:', error.message);
  setError(error.message);
}
```

### Safe JSON Extraction
```javascript
import { extractJSON, validateAIResponse } from './utils/jsonExtractor';

const dirtyText = `Here's the result:
\`\`\`json
{"summary": "...", "results": [...]}
\`\`\``;

const data = extractJSON(dirtyText);  // Extracts & parses
validateAIResponse(data);              // Validates structure
```

---

## Next: Development vs Deployment

### During Development
Run the dev server:
```bash
npm run dev
```
Hot reload enabled. Build when ready for testing.

### Before Deploying
```bash
npm run build
```
Creates optimized `dist/` folder.

### Security Note
Never commit `.env` with real API keys. Use:
- `.env.example` to show required variables
- `.env` (local, not committed) for actual values

---

## Testing Different Prompts

Try these to test the AI:

1. **Simple Q&A**
   - "What is machine learning?"

2. **Recommendations**
   - "Best free video editing software"
   - "Top yoga poses for beginners"

3. **How-To Guides**
   - "How to make homemade pasta?"
   - "Steps to learn Python programming"

4. **Comparisons**
   - "Compare Netflix vs Disney+"
   - "Android vs iOS differences"

5. **Technical**
   - "Explain blockchain in simple terms"
   - "What is RESTful API?"

---

## Monitoring & Debugging

### Check Console (in extension popup)
```
Press F12 → Console tab
Look for errors or API responses
```

### Network Requests
```
F12 → Network tab
Search for "openrouter" to see API calls
```

### Check Response Structure
Each response must have:
```json
{
  "summary": "string (required)",
  "results": [
    {
      "title": "string",
      "description": "string"
    }
  ],
  "sources": ["string", "string"]
}
```

---

## What Comes Next?

After confirming it works:

1. **Add more features** - History, favorites, etc.
2. **Custom prompts** - Different AI models per category
3. **Backend integration** - Move API key to secure server
4. **Publish** - Chrome Web Store submission

See `README.md` for full next steps.

---

**Status:** ✅ Ready to Use
**Time to Setup:** ~5 minutes
**Cost:** Free (OpenRouter has free tier)

Good luck! 🚀
