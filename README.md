# Intentify AI Browser Assistant

A Chrome extension that turns user intent into actionable insights using AI. Built with React, Vite, Tailwind CSS, and OpenRouter API.

## Features

- 🤖 AI-powered intent understanding
- 📝 Structured JSON responses
- ⚡ Real-time API integration
- 🎨 Modern dark UI with animations
- ⚠️ Graceful error handling
- 📦 Production-ready code structure

## Setup

### Step 1: Get Groq Cloud API Key

1. Visit [Groq Console](https://console.groq.com)
2. Sign up (free tier with generous API credits)
3. Go to [API Keys](https://console.groq.com/keys)
4. Create a new API key and copy it

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and add your API key:

```env
VITE_GROQ_API_KEY=your_api_key_here_gsk_...
```

**Never commit `.env` to Git!** It's already in `.gitignore`.

### 3. Install & Build

```bash
npm install
npm run build
```

### 4. Load in Chrome

1. Open Chrome: `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `dist/` folder
5. Click the extension icon to open

## Project Structure

```
src/
├── App.jsx              # Main component with state
├── main.jsx             # React entry point
├── index.css            # Global styles + Tailwind
├── components/
│   ├── InputBox.jsx     # Input textarea + submit
│   ├── ResultCard.jsx   # Individual result card
│   ├── ResponsePanel.jsx # Results container
│   ├── Loader.jsx       # Loading state
│   └── ErrorMessage.jsx # Error display
├── services/
│   └── ai.js            # OpenRouter API integration
└── utils/
    └── jsonExtractor.js # Safe JSON parsing helpers
```

## How It Works

### 1. User Input
User types intent in the text area and clicks Submit.

### 2. API Call
```javascript
getAIResponse(input)
  ↓
Calls Groq Cloud Chat API
  ↓
Mixtral 8x7b or Llama model processes intent (ultrafast!)
  ↓
Returns structured JSON response
```

### 3. Safe JSON Parsing
The response might contain markdown, extra text, or code blocks. `extractJSON()` safely extracts and parses the JSON.

### 4. Validation
`validateAIResponse()` ensures the response has required fields:
- `summary` (string)
- `results` (array of objects with `title` and `description`)
- `sources` (array of strings)

### 5. UI Display
Valid response → Render summary + result cards + sources
Invalid/Error → Show fallback message with troubleshooting info

## API Reference

### `getAIResponse(userInput)`

Calls OpenRouter API and returns structured response.

```javascript
import { getAIResponse } from './services/ai';

try {
  const response = await getAIResponse('Best laptops under 80k');
  console.log(response);
  // {
  //   summary: "...",
  //   results: [{title: "...", description: "..."}],
  //   sources: ["..."]
  // }
} catch (error) {
  console.error(error.message);
}
```

### `extractJSON(text)`

Safely extracts JSON from text that might contain markdown or extra content.

```javascript
import { extractJSON } from './utils/jsonExtractor';

const text = `Here's the result:
\`\`\`json
{"summary": "...", "results": [...]}
\`\`\``;

const json = extractJSON(text); // Works!
```

### `getFallbackResponse(userInput)`

Returns a fallback response when API fails.

```javascript
const fallback = getFallbackResponse('user input');
// Shows error message with actionable help
```

## Example Request & Response

### Request
```
User Input: "Best laptops under 80k"
```

### API Call (Internal)
```json
{
  "model": "meta-llama/llama-3.3-70b-instruct",
  "messages": [
    {
      "role": "system",
      "content": "[System prompt for structured JSON output]"
    },
    {
      "role": "user",
      "content": "Best laptops under 80k"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 1024
}
```

### API Response (Parsed)
```json
{
  "summary": "Here are three excellent laptops under 80k with great performance and battery life for students and professionals.",
  "results": [
    {
      "title": "Dell XPS 13",
      "description": "13-inch FHD display, Intel i5, 8GB RAM, 512GB SSD. Lightweight at 1.2kg with 12-hour battery."
    },
    {
      "title": "ASUS VivoBook 14",
      "description": "14-inch FHD, AMD Ryzen 5, 8GB RAM, 256GB SSD. Great value with Thunderbolt 4 and 10-hour battery."
    },
    {
      "title": "Lenovo ThinkPad E14",
      "description": "14-inch display, Intel i5, 8GB RAM, 512GB SSD. Business-grade build quality, excellent keyboard."
    }
  ],
  "sources": ["TechRadar", "Laptop Mag", "NotebookCheck"]
}
```

### UI Display
```
INTENTIFY ASSISTANT
Ask once. Get outcomes.

[Input area pre-filled with: "Best laptops under 80k"]

SUMMARY
Here are three excellent laptops under 80k with great performance and battery life...

┌─────────────────────────────────────────┐
│ Dell XPS 13                             │
│ 13-inch FHD display, Intel i5, 8GB RAM │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ ASUS VivoBook 14                        │
│ 14-inch FHD, AMD Ryzen 5, great value   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Lenovo ThinkPad E14                     │
│ Business-grade build, excellent keyboard│
└─────────────────────────────────────────┘

SOURCES
[TechRadar] [Laptop Mag] [NotebookCheck]
```

## Error Handling

### Missing API Key
```
Error: OpenRouter API key not found. Add VITE_OPENROUTER_API_KEY to .env file.
```
✅ **Fix:** Create `.env` file with your API key

### Invalid JSON Response
```
Error: AI API Error: Failed to parse JSON
```
✅ **Fix:** System prompt enforces JSON output; usually self-corrects. If persistent, check:
- API key is valid
- Model name is correct
- Network connection is stable

### API Rate Limit
```
Error: AI API Error: 429 Too Many Requests
```
✅ **Fix:** Wait a moment and retry. OpenRouter free tier has rate limits.

### Network Error
```
Error: AI API Error: Failed to fetch
```
✅ **Fix:**
- Check internet connection
- Ensure CORS is not blocking (it shouldn't be, OpenRouter handles this)
- Check extension permissions in `manifest.json`

## Troubleshooting

### Extension doesn't load in Chrome
1. Check `dist/manifest.json` exists
2. Run `npm run build`
3. Reload extension page
4. Check Chrome DevTools Console for errors

### "API key not found" error
1. Create `.env` file in project root
2. Add `VITE_OPENROUTER_API_KEY=your_key_here`
3. Run `npm run build` again
4. Reload extension

### API returns error
1. Check Console (F12 → Dev Tools)
2. Copy error message
3. Visit OpenRouter dashboard to verify key is valid
4. Check request quota

### Response shows error message
1. Verify API key in `.env`
2. Check internet connection
3. Try a simpler query (e.g., "Hello")
4. Check OpenRouter status page

## Next Steps

After testing the AI integration:

1. **Add Backend**
   - Move API calls to Node.js/Express backend
   - Store API key securely (never expose in frontend)
   - Add rate limiting and caching

2. **Improve Prompts**
   - Create category-specific prompts
   - Fine-tune output format
   - Add multi-turn conversations

3. **Add Features**
   - History/saved results
   - Custom API endpoints
   - Different AI models/providers
   - Conversation memory

4. **Polish**
   - Add tests
   - Improve error messages
   - Add analytics
   - Deploy as real Chrome Web Store extension

## Testing Locally

### Quick Test
```bash
npm run build
# Load dist/ in Chrome
# Type: "Tell me about React"
# Should show AI response in ~2-5 seconds
```

### Test Different Inputs

Try these prompts to test the system:

1. **Simple question**
   - "What is React?"
   - Expected: AI explains React clearly

2. **Product recommendation**
   - "Best headphones under 5000"
   - Expected: 3 product suggestions with prices

3. **How-to request**
   - "How do I learn JavaScript?"
   - Expected: Step-by-step learning path

4. **Technical comparison**
   - "Compare Python vs JavaScript"
   - Expected: Detailed comparison table

## Files Reference

### `src/services/ai.js`
- `getAIResponse(userInput)` - Main API integration
- `getFallbackResponse(userInput)` - Error fallback

### `src/utils/jsonExtractor.js`
- `extractJSON(text)` - Safely parse JSON from text
- `validateAIResponse(data)` - Validate response structure

### `src/components/ErrorMessage.jsx`
- Error display component with icon and message

### `src/App.jsx`
- State management (input, loading, response, error)
- API call handling
- Props distribution to child components

## Browser Compatibility

- ✅ Chrome (v90+)
- ✅ Edge (v90+)
- ✅ Brave (latest)
- ✅ Chromium-based browsers

## License

MIT - Feel free to use, modify, and distribute.

## Support

For support with:
- **Groq Cloud API**: Visit https://console.groq.com/docs
- **React/Vite**: Check https://vitejs.dev and https://react.dev
- **Chrome Extension**: Visit https://developer.chrome.com/docs/extensions/

---

**Last Updated:** March 17, 2026
**Status:** Production Ready ✅
