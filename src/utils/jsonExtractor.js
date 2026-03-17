/**
 * Safely extract JSON from a string that might contain extra text, markdown, etc.
 * Handles common API response patterns (```json ... ``` blocks, leading/trailing text)
 */
export function extractJSON(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Invalid input: expected string');
  }

  // Remove markdown code block wrappers if present
  let cleaned = text.trim();

  // Pattern 1: ```json ... ``` or ``` ... ```
  const jsonBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonBlockMatch) {
    cleaned = jsonBlockMatch[1].trim();
  }

  // Pattern 2: Extract JSON object enclosed in { ... }
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    cleaned = jsonMatch[0];
  }

  // Pattern 3: Extract JSON array enclosed in [ ... ]
  if (!jsonMatch) {
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      cleaned = arrayMatch[0];
    }
  }

  try {
    const parsed = JSON.parse(cleaned);
    return parsed;
  } catch (error) {
    throw new Error(`Failed to parse JSON: ${error.message}`);
  }
}

/**
 * Validate that parsed response has required fields
 */
export function validateAIResponse(data) {
  const validTags = new Set(['best', 'value', 'alternative']);

  if (!data || typeof data !== 'object') {
    throw new Error('Response must be a valid object');
  }

  if (!data.summary || typeof data.summary !== 'string') {
    throw new Error('Response must include "summary" as a string');
  }

  if (!Array.isArray(data.results)) {
    throw new Error('Response must include "results" as an array');
  }

  data.results.forEach((item, index) => {
    if (!item.title || typeof item.title !== 'string') {
      throw new Error(`results[${index}]: missing or invalid "title"`);
    }
    if (!item.description || typeof item.description !== 'string') {
      throw new Error(`results[${index}]: missing or invalid "description"`);
    }
    if (!item.tag || typeof item.tag !== 'string' || !validTags.has(item.tag)) {
      throw new Error(`results[${index}]: missing or invalid "tag"`);
    }
  });

  return true;
}
