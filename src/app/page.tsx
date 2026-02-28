'use client';

import { useState } from 'react';
import SearchUI from '@/components/SearchUI';
import SearchResultsTable from '@/components/SearchResultsTable';
import { SearchFilters, SearchResult } from '@/lib/search/searchEngine';
import { exportToCSV, exportToJSON } from '@/lib/export';

interface SearchResponse {
  success: boolean;
  data: SearchResult[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function Home() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalPages, setTotalPages] = useState(0);
  const [currentFilters, setCurrentFilters] = useState<SearchFilters>({});

  const handleSearch = async (filters: SearchFilters, limit: number, offset: number) => {
    setLoading(true);
    setCurrentFilters(filters);
    setPageSize(limit);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters, limit, offset }),
      });

      const result: SearchResponse = await response.json();
      if (result.success) {
        setResults(result.data);
        setTotalResults(result.total);
        setCurrentPage(result.page);
        setTotalPages(result.totalPages);
      } else {
        alert(`Search error: ${result.data || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Search error:', error);
      alert('An error occurred during search');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    const offset = (page - 1) * pageSize;
    handleSearch(currentFilters, pageSize, offset);
  };

  const handleExport = (format: 'csv' | 'json') => {
    if (format === 'csv') {
      exportToCSV(results, `fiber-ai-results-${Date.now()}.csv`);
    } else {
      exportToJSON(results, `fiber-ai-results-${Date.now()}.json`);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Fiber AI Technology Search</h1>
          <p className="text-gray-600">
            Search companies by technologies, metadata, and technology stats
          </p>
        </header>

        <SearchUI onSearch={handleSearch} loading={loading} />

        {totalResults > 0 && (
          <div className="mt-8">
            <SearchResultsTable
              results={results}
              total={totalResults}
              page={currentPage}
              pageSize={pageSize}
              totalPages={totalPages}
              loading={loading}
              onPageChange={handlePageChange}
              onExport={handleExport}
            />
          </div>
        )}
      </div>
    </main>
  );
}
