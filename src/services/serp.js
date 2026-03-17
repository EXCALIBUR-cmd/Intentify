// In dev, route through Vite proxy to avoid CORS.
// In production (Chrome extension), call SerpAPI directly — allowed via host_permissions.
const SERP_API_URL = import.meta.env.DEV
  ? '/serpapi/search.json'
  : 'https://serpapi.com/search.json';
const SEARCH_RESULT_LIMIT = 5;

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

function pickDomain(link) {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function isDomainMatch(link, domainNeedle) {
  if (!link || !domainNeedle) {
    return false;
  }

  return pickDomain(link).includes(domainNeedle);
}

function normalizeBuyingLinks(shoppingResult) {
  const productLink = shoppingResult.product_link || shoppingResult.link || '';
  const sources = Array.isArray(shoppingResult.sources) ? shoppingResult.sources : [];
  const sourceLinks = sources
    .map((source) => source.link || '')
    .filter(Boolean);
  const candidates = [productLink, ...sourceLinks];

  return {
    amazon: candidates.find((link) => isDomainMatch(link, 'amazon.')) || '',
    flipkart: candidates.find((link) => isDomainMatch(link, 'flipkart.')) || '',
    official: candidates[0] || ''
  };
}

function normalizeShoppingResult(result) {
  const title = result.title || '';
  const source = result.source || result.seller || '';
  const price = result.price || '';
  const rating = result.rating ? `${result.rating}⭐` : '';
  const snippetParts = [price, source && `Source: ${source}`, rating && `Rating: ${rating}`].filter(Boolean);
  
  // Log all fields for debugging
  console.log(`[Shopping Raw] "${title}":`, {
    thumbnail: result.thumbnail ? result.thumbnail.substring(0, 50) : 'N/A',
    serpapi_thumbnail: result.serpapi_thumbnail ? result.serpapi_thumbnail.substring(0, 50) : 'N/A',
    product_thumbnail: result.product_thumbnail ? result.product_thumbnail.substring(0, 50) : 'N/A',
    image: result.image ? result.image.substring(0, 50) : 'N/A',
    primary_image: result.primary_image ? result.primary_image.substring(0, 50) : 'N/A',
    product_link: result.product_link ? result.product_link.substring(0, 50) : 'N/A',
    seller: result.seller || 'N/A'
  });
  
  const imageCandidates = [
    result.thumbnail,
    result.serpapi_thumbnail,
    result.product_thumbnail,
    result.image,
    Array.isArray(result.thumbnails) ? result.thumbnails[0] : '',
    Array.isArray(result.images) ? result.images[0] : '',
    result.primary_image
  ]
    .filter((value) => typeof value === 'string' && value.trim());

  const selectedImage = imageCandidates[0] || '';
  if (selectedImage) {
    console.log(`[Shopping] Image selected for "${title}":`, selectedImage.substring(0, 100));
  }

  return {
    title,
    snippet: snippetParts.join(' | '),
    link: result.product_link || result.link || '',
    image: selectedImage,
    rating,
    source,
    links: normalizeBuyingLinks(result)
  };
}

function normalizeOrganicResult(result) {
  return {
    title: result.title || 'Untitled result',
    snippet: result.snippet || result.rich_snippet?.top?.detected_extensions?.price || 'No description available.',
    link: result.link || '',
    image: '',
    rating: '',
    source: '',
    links: {
      amazon: '',
      flipkart: '',
      official: result.link || ''
    }
  };
}

function mergeResultData(primary, shoppingMatch) {
  if (!shoppingMatch) {
    return primary;
  }

  return {
    ...primary,
    image: primary.image || shoppingMatch.image || '',
    rating: primary.rating || shoppingMatch.rating || '',
    source: primary.source || shoppingMatch.source || '',
    links: {
      amazon: primary.links.amazon || shoppingMatch.links.amazon || '',
      flipkart: primary.links.flipkart || shoppingMatch.links.flipkart || '',
      official: primary.links.official || shoppingMatch.links.official || primary.link || ''
    }
  };
}

function findShoppingMatch(organicResult, shoppingResults) {
  const organicTitle = normalizeTitle(organicResult.title);

  if (!organicTitle) {
    return null;
  }

  let bestMatch = null;
  let bestScore = 0;

  for (const shoppingResult of shoppingResults) {
    const shoppingTitle = normalizeTitle(shoppingResult.title);
    if (!shoppingTitle) {
      continue;
    }

    const overlap = organicTitle
      .split(' ')
      .filter((token) => token.length > 2 && shoppingTitle.includes(token)).length;

    if (overlap > bestScore) {
      bestScore = overlap;
      bestMatch = shoppingResult;
    }
  }

  if (bestMatch && bestScore > 1) {
    console.log(`[Match] Organic "${organicResult.title}" matched shopping with score ${bestScore}, image:`, bestMatch.image ? bestMatch.image.substring(0, 50) : 'N/A');
  }

  return bestScore > 1 ? bestMatch : null;
}

function normalizeSearchResult(result) {
  return normalizeOrganicResult(result);
}

export async function getSearchResults(query) {
  const apiKey = import.meta.env.VITE_SERPAPI_KEY;

  if (!apiKey) {
    throw new Error('SerpAPI key not found. Add VITE_SERPAPI_KEY to .env file.');
  }

  const commonParams = {
    q: query,
    api_key: apiKey,
    gl: 'in',
    hl: 'en'
  };

  const organicParams = new URLSearchParams({
    engine: 'google',
    ...commonParams,
    num: String(SEARCH_RESULT_LIMIT),
  });

  const shoppingParams = new URLSearchParams({
    engine: 'google_shopping_light',
    ...commonParams,
    num: String(SEARCH_RESULT_LIMIT)
  });

  const [organicResponse, shoppingResponse] = await Promise.all([
    fetch(`${SERP_API_URL}?${organicParams.toString()}`),
    fetch(`${SERP_API_URL}?${shoppingParams.toString()}`)
  ]);

  if (!organicResponse.ok) {
    throw new Error(`SerpAPI request failed with status ${organicResponse.status}`);
  }

  const organicData = await organicResponse.json();
  const shoppingData = shoppingResponse.ok
    ? await shoppingResponse.json()
    : { shopping_results: [] };
  
  console.log(`[SerpAPI Raw] Organic results count:`, Array.isArray(organicData.organic_results) ? organicData.organic_results.length : 0);
  console.log(`[SerpAPI Raw] Shopping response ok:`, shoppingResponse.ok, `| Status:`, shoppingResponse.status);
  
  const shoppingResults = Array.isArray(shoppingData.shopping_results) 
    ? shoppingData.shopping_results 
    : (Array.isArray(shoppingData.results) ? shoppingData.results : []);
  
  console.log(`[SerpAPI Raw] Shopping results count:`, shoppingResults.length);
  
  if (shoppingResults.length > 0) {
    console.log(`[SerpAPI Raw] First shopping result keys:`, Object.keys(shoppingResults[0]));
    console.log(`[SerpAPI Raw] First result:`, shoppingResults[0]);
  }
  
  const organicResults = Array.isArray(organicData.organic_results) ? organicData.organic_results : [];
  const normalizedShoppingResults = shoppingResults
    .slice(0, SEARCH_RESULT_LIMIT)
    .map(normalizeShoppingResult)
    .filter((result) => result.title && result.link);

  console.log(`[SerpAPI] Organic: ${organicResults.length} results | Shopping: ${normalizedShoppingResults.length} results (${normalizedShoppingResults.filter((r) => r.image).length} with images)`);

  const finalResults = organicResults
    .slice(0, SEARCH_RESULT_LIMIT)
    .map(normalizeSearchResult)
    .map((organicResult) => mergeResultData(organicResult, findShoppingMatch(organicResult, normalizedShoppingResults)))
    .filter((result) => result.title && result.link);

  console.log(`[Final] ${finalResults.length} results (${finalResults.filter((r) => r.image).length} with images)`);

  return finalResults;
}
