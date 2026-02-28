'use client';

import { SearchResult } from '@/lib/search/searchEngine';
import { useState } from 'react';

interface SearchResultsTableProps {
  results: SearchResult[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onExport: (format: 'csv' | 'json') => void;
}

export default function SearchResultsTable({
  results,
  total,
  page,
  pageSize,
  totalPages,
  loading = false,
  onPageChange,
  onExport,
}: SearchResultsTableProps) {
  const [sortColumn, setSortColumn] = useState<keyof SearchResult | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleSort = (column: keyof SearchResult) => {
    if (sortColumn === column) {
      // Toggle sort order when clicking the same column
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new column and default to ascending
      setSortColumn(column);
      setSortOrder('asc');
    }
  };

  // Apply sorting to results
  const sortedResults = [...results].sort((a, b) => {
    if (!sortColumn) return 0;

    const aValue = a[sortColumn];
    const bValue = b[sortColumn];

    // Handle null/undefined values
    if (aValue === null || aValue === undefined) return sortOrder === 'asc' ? 1 : -1;
    if (bValue === null || bValue === undefined) return sortOrder === 'asc' ? -1 : 1;

    // Compare values
    let comparison = 0;
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      comparison = aValue.toLowerCase().localeCompare(bValue.toLowerCase());
    } else if (typeof aValue === 'number' && typeof bValue === 'number') {
      comparison = aValue - bValue;
    } else {
      comparison = String(aValue).localeCompare(String(bValue));
    }

    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-gray-800">
          Results ({total} total)
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => onExport('csv')}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium transition"
            disabled={results.length === 0}
          >
            Export CSV
          </button>
          <button
            onClick={() => onExport('json')}
            className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 font-medium transition"
            disabled={results.length === 0}
          >
            Export JSON
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Loading results...</p>
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">No results found. Try adjusting your filters.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto mb-6">
            <table className="w-full border-collapse border border-gray-300">
              <thead className="bg-gray-100">
                <tr>
                  <th
                    className="border border-gray-300 px-4 py-2 text-left cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort('domain')}
                  >
                    Domain {sortColumn === 'domain' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="border border-gray-300 px-4 py-2 text-left cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort('name')}
                  >
                    Company Name {sortColumn === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="border border-gray-300 px-4 py-2 text-left cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort('category')}
                  >
                    Category {sortColumn === 'category' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="border border-gray-300 px-4 py-2 text-left cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort('country')}
                  >
                    Country {sortColumn === 'country' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="border border-gray-300 px-4 py-2 text-center cursor-pointer hover:bg-gray-200"
                    onClick={() => handleSort('techCount')}
                  >
                    Tech Count {sortColumn === 'techCount' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="border border-gray-300 px-4 py-2 text-left">Technologies</th>
                </tr>
              </thead>
              <tbody>
                {sortedResults.map((result) => (
                  <tr key={result.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-2 font-mono text-sm text-blue-600">
                      <a href={`https://${result.domain}`} target="_blank" rel="noopener noreferrer">
                        {result.domain}
                      </a>
                    </td>
                    <td className="border border-gray-300 px-4 py-2">{result.name || '-'}</td>
                    <td className="border border-gray-300 px-4 py-2 text-sm">{result.category || '-'}</td>
                    <td className="border border-gray-300 px-4 py-2 text-sm">
                      {result.state && result.country ? `${result.state}, ${result.country}` : result.country || '-'}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-center font-semibold text-blue-600">
                      {result.techCount || 0}
                    </td>
                    <td className="border border-gray-300 px-4 py-2">
                      <div className="flex flex-wrap gap-1">
                        {result.technologies && result.technologies.length > 0 ? (
                          result.technologies.slice(0, 5).map((tech) => (
                            <span
                              key={tech.id}
                              className="inline-block px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded border border-blue-200"
                              title={tech.category}
                            >
                              {tech.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                        {result.technologies && result.technologies.length > 5 && (
                          <span className="text-gray-500 text-xs">
                            +{result.technologies.length - 5} more
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-gray-600">
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} results
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => onPageChange(1)}
                disabled={page === 1}
                className="px-3 py-1 border border-gray-300 rounded-md disabled:opacity-50 hover:bg-gray-100"
              >
                First
              </button>
              <button
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
                className="px-3 py-1 border border-gray-300 rounded-md disabled:opacity-50 hover:bg-gray-100"
              >
                Previous
              </button>
              <div className="flex items-center gap-2 px-4">
                <span className="text-sm font-medium">
                  Page {page} of {totalPages}
                </span>
              </div>
              <button
                onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages}
                className="px-3 py-1 border border-gray-300 rounded-md disabled:opacity-50 hover:bg-gray-100"
              >
                Next
              </button>
              <button
                onClick={() => onPageChange(totalPages)}
                disabled={page === totalPages}
                className="px-3 py-1 border border-gray-300 rounded-md disabled:opacity-50 hover:bg-gray-100"
              >
                Last
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
