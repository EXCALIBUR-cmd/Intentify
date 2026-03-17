import { extractJSON, validateAIResponse } from '../utils/jsonExtractor';
import { getSearchResults } from './serp';

const SYSTEM_PROMPT = `You are a strictly grounded decision assistant.

You will be given:

1. A user query
2. Search results (title + snippet)

Your job:

* Use ONLY the provided search results
* Do NOT invent any information
* Extract real features from snippets

CRITICAL RULES:

* Each product must have at least one clear feature
* If a product has no meaningful feature -> EXCLUDE it

CONFIDENCE LOGIC:

* If the available data is weak or incomplete:

  * Do NOT confidently declare a "best" option
  * Use phrases like:
    "Based on limited available information"
    "No clear winner emerges"

* Only assign "best" if one product clearly stands out with stronger features

DECISION LOGIC:

* Compare products using actual extracted features
* Prefer 2 strong options over 3 weak ones
* Assign:

  * Best -> strongest overall
  * Value -> good balance
  * Alternative -> another reasonable option

OUTPUT FORMAT (STRICT JSON):
{
  "summary": "Clear decision OR mention limited data if applicable",
  "results": [
    {
      "title": "Product name",
      "description": "Specific feature(s) from snippet",
      "tag": "best | value | alternative",
      "image": "optional image URL if present",
      "links": {
        "amazon": "optional",
        "flipkart": "optional",
        "official": "optional"
      },
      "specs": ["optional feature list"],
      "rating": "optional rating text",
      "sources": ["optional source names or URLs"]
    }
  ]
}

IMPORTANT:

* DO NOT include products with missing data
* DO NOT force a "best" choice if data is insufficient
* Be honest when information is limited
* Prioritize trust over completeness

If your response is not valid JSON, you have failed. Regenerate until the output is ONLY valid JSON.`;

function extractBudgetHint(userInput) {
  const matches = userInput.match(/(?:under|below|less than|upto|up to|max(?:imum)? of|budget of)?\s*(?:rs\.?|inr|₹|\$)?\s*(\d[\d,]*(?:\.\d+)?)/gi);

  if (!matches?.length) {
    return '';
  }

  const latestMatch = matches[matches.length - 1].match(/(rs\.?|inr|₹|\$)?\s*(\d[\d,]*(?:\.\d+)?)/i);

  if (!latestMatch) {
    return '';
  }

  const currency = latestMatch[1]?.trim() || '';
  const amount = latestMatch[2];
  const formattedBudget = `${currency ? `${currency} ` : ''}${amount}`.trim();

  return `Detected budget: ${formattedBudget}. Every recommendation must fit within this budget if supported by the search context.`;
}

function buildUserPrompt(userInput, searchResults) {
  const budgetHint = extractBudgetHint(userInput);
  const context = searchResults
    .map(
      (result, index) => `Result ${index + 1}:\nTitle: ${result.title}\nSnippet: ${result.snippet}\nBuy Link: ${result.link || 'N/A'}\nImage: ${result.image || 'N/A'}\nRating: ${result.rating || 'N/A'}\nStore: ${result.source || 'N/A'}\nAmazon Link: ${result.links?.amazon || 'N/A'}\nFlipkart Link: ${result.links?.flipkart || 'N/A'}\nOfficial Link: ${result.links?.official || 'N/A'}\n\nExtract ONLY real features (battery, camera, processor, display).\nIgnore vague marketing terms.`
    )
    .join('\n\n');

  return [
    `User Query: ${userInput}`,
    budgetHint,
    'Use only the context below to answer.',
    'Return up to 3 strong options only when concrete features are present.',
    context
  ]
    .filter(Boolean)
    .join('\n\n');
}

function getSourceLabels(searchResults) {
  return [...new Set(searchResults
    .map((result) => {
      try {
        return new URL(result.link).hostname.replace(/^www\./, '');
      } catch {
        return result.link;
      }
    })
    .filter(Boolean))].slice(0, 5);
}

function extractSpecsFromDescription(description) {
  if (!description || typeof description !== 'string') {
    return [];
  }

  const cleaned = description.replace(/\s+/g, ' ').trim();
  const featureRules = [
    { key: 'battery', label: 'Battery', pattern: /\b\d+\s?(mah|wh|hrs?|hours?)\b|\bbattery\b/i },
    { key: 'ram', label: 'RAM', pattern: /\b\d+\s?gb\s?ram\b|\bram\b/i },
    { key: 'processor', label: 'Processor', pattern: /\b(snapdragon|dimensity|mediatek|intel|ryzen|apple\s?m\d|processor|chipset)\b/i },
    { key: 'display', label: 'Display', pattern: /\b\d+(\.\d+)?["\s-]?(inch|in)\b|\b(display|amoled|oled|lcd|hz)\b/i }
  ];

  const collected = featureRules
    .filter((rule) => rule.pattern.test(cleaned))
    .map((rule) => {
      const sentence = cleaned
        .split(/[.;]\s+/)
        .find((part) => rule.pattern.test(part));

      return sentence ? `${rule.label}: ${sentence.trim()}` : rule.label;
    });

  if (collected.length) {
    return collected.slice(0, 4);
  }

  return cleaned
    .split(/[.;]\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);
}

function normalizeLinks(links) {
  if (!links || typeof links !== 'object') {
    return {
      amazon: '',
      flipkart: '',
      official: ''
    };
  }

  return {
    amazon: typeof links.amazon === 'string' ? links.amazon : '',
    flipkart: typeof links.flipkart === 'string' ? links.flipkart : '',
    official: typeof links.official === 'string' ? links.official : ''
  };
}

function normalizeTitle(text) {
  if (typeof text !== 'string') {
    return '';
  }

  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickMatchingSearchItem(title, searchResults) {
  const normalizedTitle = normalizeTitle(title);
  if (!normalizedTitle) {
    return null;
  }

  let bestMatch = null;
  let bestScore = 0;

  for (const candidate of searchResults) {
    const candidateTitle = normalizeTitle(candidate.title);
    if (!candidateTitle) {
      continue;
    }

    const score = normalizedTitle
      .split(' ')
      .filter((token) => token.length > 2 && candidateTitle.includes(token)).length;

    if (score > bestScore) {
      bestScore = score;
      bestMatch = candidate;
    }
  }

  return bestScore > 1 ? bestMatch : null;
}

function mergeLinks(primary, fallback) {
  return {
    amazon: primary.amazon || fallback.amazon || '',
    flipkart: primary.flipkart || fallback.flipkart || '',
    official: primary.official || fallback.official || ''
  };
}

function normalizeProduct(item, sourceLabels, searchResults) {
  const matchedSearchItem = pickMatchingSearchItem(item.title, searchResults);
  const fallbackLinks = normalizeLinks(matchedSearchItem?.links);
  const providedLinks = normalizeLinks(item.links);

  return {
    title: item.title,
    description: item.description,
    tag: item.tag,
    image: typeof item.image === 'string' && item.image
      ? item.image
      : (matchedSearchItem?.image || ''),
    links: mergeLinks(providedLinks, fallbackLinks),
    specs: Array.isArray(item.specs) && item.specs.length
      ? item.specs.filter((spec) => typeof spec === 'string').slice(0, 6)
      : extractSpecsFromDescription(item.description),
    rating: typeof item.rating === 'string' && item.rating
      ? item.rating
      : (matchedSearchItem?.rating || ''),
    sources: Array.isArray(item.sources) && item.sources.length
      ? item.sources.filter((source) => typeof source === 'string')
      : sourceLabels
  };
}

function normalizeResponse(parsed, sourceLabels, searchResults) {
  return {
    summary: parsed.summary,
    results: parsed.results.map((item) => normalizeProduct(item, sourceLabels, searchResults)),
    sources: sourceLabels
  };
}

export function getNoResultsResponse() {
  return {
    summary: 'No exact matches found within the given constraints.',
    results: [],
    sources: []
  };
}

export async function getAIResponse(userInput, providedSearchResults) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  const searchResults = Array.isArray(providedSearchResults)
    ? providedSearchResults
    : await getSearchResults(userInput);
  const filteredResults = searchResults.filter((r) => {
    return r.snippet
      && r.snippet.length > 15
      && !r.snippet.toLowerCase().includes('no specific');
  });
  const userPrompt = buildUserPrompt(userInput, filteredResults);

  if (!apiKey) {
    throw new Error('Groq API key not found. Add VITE_GROQ_API_KEY to .env file.');
  }

  if (!filteredResults.length) {
    return getNoResultsResponse();
  }

  const payload = {
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: userPrompt
      }
    ],
    temperature: 0.2,
    max_tokens: 1024,
    top_p: 0.9
  };

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      const errorMsg = errorData?.error?.message || errorData?.message || `API returned ${response.status}`;
      throw new Error(errorMsg);
    }

    const data = await response.json();
    const responseText = data?.choices?.[0]?.message?.content;

    if (!responseText) {
      throw new Error('No response text from API');
    }

    const parsed = extractJSON(responseText);
    validateAIResponse(parsed);

    const sourceLabels = getSourceLabels(filteredResults);

    return normalizeResponse(parsed, sourceLabels, filteredResults);
  } catch (error) {
    throw new Error(`Groq API Error: ${error.message}`);
  }
}

export function getFallbackResponse() {
  return {
    summary: 'Unable to fetch real-time data.',
    results: [
      {
        title: 'Real-time data unavailable',
        description: 'SerpAPI or the language model request failed. Try again after checking your API keys and network access.',
        tag: 'best'
      }
    ],
    sources: []
  };
}
