import { useEffect, useMemo, useState } from 'react';
import InputBox from './components/InputBox';
import Loader from './components/Loader';
import ResponsePanel from './components/ResponsePanel';
import ProductDetails from './components/ProductDetails';
import ErrorMessage from './components/ErrorMessage';
import { getAIResponse, getFallbackResponse, getNoResultsResponse } from './services/ai';
import { getSearchResults } from './services/serp';
import { MOCK_RESPONSE } from './utils/mockResponse';

function App() {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [responseData, setResponseData] = useState(null);
  const [error, setError] = useState(null);
  const [selectedProductTitle, setSelectedProductTitle] = useState('');

  useEffect(() => {
    const results = responseData?.results;
    if (!Array.isArray(results) || !results.length) {
      setSelectedProductTitle('');
      return;
    }

    const bestProduct = results.find((item) => item?.tag?.toLowerCase() === 'best') || results[0];
    setSelectedProductTitle(bestProduct?.title || '');
  }, [responseData]);

  const selectedProduct = useMemo(() => {
    if (!Array.isArray(responseData?.results)) {
      return null;
    }

    return responseData.results.find((item) => item.title === selectedProductTitle) || null;
  }, [responseData, selectedProductTitle]);

  const handleSubmit = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      return;
    }

    setLoading(true);
    setError(null);
    setResponseData(null);

    try {
      const searchResults = await getSearchResults(trimmed);

      if (!searchResults.length) {
        setResponseData(getNoResultsResponse());
        return;
      }

      const response = await getAIResponse(trimmed, searchResults);
      setResponseData(response);
    } catch (err) {
      setError(err.message);
      setResponseData(getFallbackResponse());
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMock = () => {
    setLoading(false);
    setError(null);
    setResponseData(MOCK_RESPONSE);
  };

  return (
    <main className="popup-shell">
      <section className="popup-panel app-layout">
        <section className="app-left space-y-4">
          <header className="space-y-2">
            <p className="font-display text-[11px] uppercase tracking-[0.22em] text-lime-300/75">Intentify Assistant</p>
            <h1 className="font-display text-2xl font-semibold text-ink">Ask once. Compare clearly.</h1>
            <p className="text-sm text-slate-300/80">Select a result card to open full product details on the right panel.</p>
          </header>

          <InputBox value={inputText} onChange={setInputText} onSubmit={handleSubmit} disabled={loading} />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleLoadMock}
              className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] uppercase tracking-[0.15em] text-slate-300 transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              Load Mock Data
            </button>
          </div>

          {error && <ErrorMessage message={error} />}
          {loading ? (
            <Loader />
          ) : (
            <ResponsePanel
              response={responseData}
              selectedProductTitle={selectedProductTitle}
              onSelectProduct={(item) => setSelectedProductTitle(item.title)}
            />
          )}
        </section>

        <section className="app-right">
          <ProductDetails product={selectedProduct} fallbackSources={responseData?.sources || []} />
        </section>
      </section>
    </main>
  );
}

export default App;
