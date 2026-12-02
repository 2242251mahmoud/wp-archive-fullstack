import { useState, useEffect } from 'react';
import './App.css';
import ItemCard from './components/ItemCard';
import SearchBar from './components/SearchBar';
import Pagination from './components/Pagination';
import Sidebar from './components/Sidebar';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const checkApiStatus = async (setStatus) => {
  setStatus('checking');
  try {
    const response = await fetch(`${API_URL}/health`);
    if (!response.ok) throw new Error('Health check failed');
    setStatus('online');
  } catch (err) {
    console.error('Error checking API health:', err);
    setStatus('offline');
  }
};

function App() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [pagination, setPagination] = useState({});
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiStatus, setApiStatus] = useState('checking');
  const [sortBy, setSortBy] = useState('updated');
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    checkApiStatus(setApiStatus);
    fetchCategories();
    fetchTrending();
  }, []);

  // Keep the latest request in charge when filters change quickly.
  useEffect(() => {
    const controller = new AbortController();

    const loadItems = async () => {
      try {
        setLoading(true);
        setError('');

        const params = new URLSearchParams({
          page: String(page),
          limit: '50',
          sort: sortBy,
        });
        if (search) params.set('search', search);
        if (selectedCategory !== 'all') params.set('category', selectedCategory);

        const response = await fetch(`${API_URL}/items?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Failed to load items');

        const data = await response.json();
        setItems(data.items);
        setPagination(data.pagination);
        setApiStatus('online');
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Error fetching items:', err);
        setApiStatus('offline');
        setError('Could not load items. Check your connection and try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadItems();
    return () => controller.abort();
  }, [page, search, selectedCategory, sortBy, retryToken]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_URL}/categories`);
      if (!response.ok) {
        throw new Error('Failed to load categories');
      }
      const data = await response.json();
      setCategories(data);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchTrending = async () => {
    try {
      const response = await fetch(`${API_URL}/items/trending/items?limit=5`);
      if (!response.ok) {
        throw new Error('Failed to load trending items');
      }
      const data = await response.json();
      setTrending(data);
    } catch (err) {
      console.error('Error fetching trending:', err);
    }
  };

  const retryAll = () => {
    checkApiStatus(setApiStatus);
    setRetryToken((current) => current + 1);
    fetchCategories();
    fetchTrending();
  };

  const totalItems = pagination.total || 0;
  const categoryLabel = selectedCategory === 'all'
    ? 'All categories'
    : categories.find((cat) => String(cat.id) === selectedCategory)?.name || 'Filtered category';

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(String(categoryId));
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="container">
          <div className="header-top-row">
            <div>
              <span className="eyebrow">The WordPress directory, curated</span>
              <h1>Find your next favorite.</h1>
            </div>
            <button
              type="button"
              className={`api-status-badge ${apiStatus}`}
              onClick={() => checkApiStatus(setApiStatus)}
              title="Click to re-check backend status"
              aria-label={`API status: ${apiStatus}. Click to check again.`}
            >
              API {apiStatus}
            </button>
          </div>
            <p>Explore standout themes and plugins, all in one place.</p>
        </div>
      </header>

      <div className="container main-content">
        <aside className="sidebar">
          <Sidebar
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            trending={trending}
          />
        </aside>

        <main className="main">
          <SearchBar value={search} onChange={handleSearch} />

          <section className="toolbar" aria-label="Results controls">
            <div className="stats-row">
              <span className="stat-pill">{totalItems.toLocaleString()} items</span>
              <span className="stat-pill">{categories.length} categories</span>
              <span className="stat-pill">{categoryLabel}</span>
            </div>

            <label className="sort-wrap" htmlFor="sortBy">
              Sort by
              <select
                id="sortBy"
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="updated">Recently updated</option>
                <option value="rating">Top rated</option>
                <option value="downloads">Most downloaded</option>
                <option value="name-asc">Name A-Z</option>
                <option value="name-desc">Name Z-A</option>
              </select>
            </label>
          </section>

          <p className="results-summary" aria-live="polite">
            {loading ? 'Finding your next favorite…' : `Showing ${items.length ? ((page - 1) * 50) + 1 : 0}–${Math.min(page * 50, totalItems)} of ${totalItems.toLocaleString()} items`}
          </p>

          {error ? (
            <div className="error-message" role="alert">
              <p>{error}</p>
              <button type="button" className="btn-retry" onClick={retryAll}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="loading" role="status">Loading the directory…</div>
          ) : items.length === 0 ? (
            <div className="no-results">
              <span className="empty-icon" aria-hidden="true">⌕</span>
              <h2>No matches just yet</h2>
              <p>Try a different search or clear your filters to explore the full directory.</p>
              <button type="button" className="btn-clear" onClick={clearFilters}>Clear filters</button>
            </div>
          ) : (
            <>
              <div className="items-grid">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>

              <Pagination
                page={pagination.page}
                pages={pagination.pages}
                onPageChange={handlePageChange}
              />
            </>
          )}
          <footer className="footer-note">Made for people who love building with WordPress.</footer>
        </main>
      </div>
    </div>
  );
}

export default App;
