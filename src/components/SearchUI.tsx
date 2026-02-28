'use client';

import { useState, useEffect } from 'react';
import { SearchFilters } from '@/lib/search/searchEngine';

interface FilterOptions {
  technologies: Array<{ id: number; name: string; category: string }>;
  categories: string[];
  countries: string[];
}

interface SearchUIProps {
  onSearch: (filters: SearchFilters, limit: number, offset: number) => void;
  loading?: boolean;
}

export default function SearchUI({ onSearch, loading = false }: SearchUIProps) {
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    technologies: [],
    categories: [],
    countries: [],
  });
  const [techSearch, setTechSearch] = useState('');
  const [showTechDropdown, setShowTechDropdown] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [companyNameSearch, setCompanyNameSearch] = useState('');
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const [companySuggestions, setCompanySuggestions] = useState<string[]>([]);

  const [filters, setFilters] = useState<SearchFilters>({
    includeTechnologies: [],
    excludeTechnologies: [],
    requireAllIncluded: false,
    techCountMin: undefined,
    techCountMax: undefined,
  });

  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 50;

  // Fetch filter options on mount
  useEffect(() => {
    async function fetchFilterOptions() {
      try {
        const response = await fetch('/api/filters');
        const result = await response.json();
        if (result.success) {
          setFilterOptions(result.data);
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
      }
    }
    fetchFilterOptions();
  }, []);

  // Update company name suggestions as user types
  useEffect(() => {
    if (companyNameSearch.trim().length > 0) {
      const suggestions = filterOptions.categories
        .filter((cat) => cat.toLowerCase().includes(companyNameSearch.toLowerCase()))
        .slice(0, 5);
      
      // Also include any matching company patterns
      const commonPatterns = [
        'amazon', 'google', 'microsoft', 'apple', 'facebook',
        'shopify', 'stripe', 'paypal', 'uber', 'airbnb'
      ];
      const matchingPatterns = commonPatterns.filter((pattern) =>
        pattern.toLowerCase().includes(companyNameSearch.toLowerCase())
      );
      
      setCompanySuggestions(Array.from(new Set([...suggestions, ...matchingPatterns])));
    } else {
      setCompanySuggestions([]);
    }
  }, [companyNameSearch, filterOptions]);

  const filteredTechnologies = filterOptions.technologies.filter((tech) =>
    tech.name.toLowerCase().includes(techSearch.toLowerCase())
  );

  const handleAddIncludeTech = (techName: string) => {
    if (!filters.includeTechnologies?.includes(techName)) {
      setFilters({
        ...filters,
        includeTechnologies: [...(filters.includeTechnologies || []), techName],
      });
    }
    setTechSearch('');
    setShowTechDropdown(false);
  };

  const handleAddExcludeTech = (techName: string) => {
    if (!filters.excludeTechnologies?.includes(techName)) {
      setFilters({
        ...filters,
        excludeTechnologies: [...(filters.excludeTechnologies || []), techName],
      });
    }
  };

  const handleRemoveIncludeTech = (techName: string) => {
    setFilters({
      ...filters,
      includeTechnologies: filters.includeTechnologies?.filter((t) => t !== techName),
    });
  };

  const handleRemoveExcludeTech = (techName: string) => {
    setFilters({
      ...filters,
      excludeTechnologies: filters.excludeTechnologies?.filter((t) => t !== techName),
    });
  };

  const handleAddCountry = (country: string) => {
    if (!filters.countries?.includes(country)) {
      setFilters({
        ...filters,
        countries: [...(filters.countries || []), country],
      });
    }
    setCountrySearch('');
    setShowCountryDropdown(false);
  };

  const handleRemoveCountry = (country: string) => {
    setFilters({
      ...filters,
      countries: filters.countries?.filter((c) => c !== country),
    });
  };

  const handleSearch = () => {
    setCurrentPage(0);
    onSearch(filters, pageSize, 0);
  };

  const handleReset = () => {
    setFilters({
      companyName: undefined,
      domain: undefined,
      category: undefined,
      countries: [],
      includeTechnologies: [],
      excludeTechnologies: [],
      requireAllIncluded: false,
      techCountMin: undefined,
      techCountMax: undefined,
    });
    setTechSearch('');
    setCurrentPage(0);
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Search Companies & Technologies</h2>

      {/* Metadata Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Company Name</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Search by company name (checks if exists in database)..."
              value={filters.companyName || ''}
              onChange={(e) => {
                setFilters({ ...filters, companyName: e.target.value || undefined });
                setCompanyNameSearch(e.target.value);
                setShowCompanyDropdown(true);
              }}
              onFocus={() => setShowCompanyDropdown(true)}
              onBlur={() => setTimeout(() => setShowCompanyDropdown(false), 200)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {showCompanyDropdown && companySuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-y-auto">
                {companySuggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setFilters({ ...filters, companyName: suggestion });
                      setCompanyNameSearch('');
                      setShowCompanyDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-blue-100 text-sm"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">💡 Type to see suggestions of companies in database</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Domain</label>
          <input
            type="text"
            placeholder="e.g., amazon.com, shopify.com..."
            value={filters.domain || ''}
            onChange={(e) => setFilters({ ...filters, domain: e.target.value || undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
          <p className="mt-1 text-xs text-gray-500">💡 Search for companies by exact domain (checks if domain exists in database)</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
          <select
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a category...</option>
            {filterOptions.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Countries (Select Multiple)</label>
          <div className="relative mb-2">
            <input
              type="text"
              placeholder="Search countries... e.g., 'US', 'GB', 'CA'"
              value={countrySearch}
              onChange={(e) => {
                setCountrySearch(e.target.value);
                setShowCountryDropdown(true);
              }}
              onFocus={() => setShowCountryDropdown(true)}
              onBlur={() => setTimeout(() => setShowCountryDropdown(false), 200)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {showCountryDropdown && filterOptions.countries.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                {filterOptions.countries
                  .filter((c) =>
                    c.toLowerCase().includes(countrySearch.toLowerCase()) &&
                    !filters.countries?.includes(c)
                  )
                  .map((country) => (
                    <button
                      key={country}
                      onClick={() => handleAddCountry(country)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-100 text-sm"
                    >
                      {country}
                    </button>
                  ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {filters.countries?.map((country) => (
              <div
                key={country}
                className="inline-flex items-center gap-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
              >
                <span>{country}</span>
                <button
                  onClick={() => handleRemoveCountry(country)}
                  className="font-bold hover:text-red-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-500">💡 Select multiple countries to find companies in any of them</p>
        </div>
      </div>

      {/* Technology Filters */}
      <div className="mb-6 p-4 bg-gray-50 rounded-md border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Technology Filters</h3>

        {/* Include Technologies */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Include Technologies (Must Have)
          </label>
          <div className="relative mb-2">
            <input
              type="text"
              placeholder="Type to search... e.g., 'React', 'Stripe', 'Shopify'"
              value={techSearch}
              onChange={(e) => {
                setTechSearch(e.target.value);
                setShowTechDropdown(true);
              }}
              onFocus={() => setShowTechDropdown(true)}
              onBlur={() => setTimeout(() => setShowTechDropdown(false), 200)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {showTechDropdown && filteredTechnologies.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                <div className="sticky top-0 bg-gray-50 px-3 py-2 border-b text-xs font-semibold text-gray-600">
                  {filteredTechnologies.length} results
                </div>
                {filteredTechnologies.slice(0, 15).map((tech) => (
                  <button
                    key={tech.id}
                    onClick={() => handleAddIncludeTech(tech.name)}
                    className="w-full text-left px-3 py-2 hover:bg-blue-100 text-sm flex justify-between items-center"
                  >
                    <span>{tech.name}</span>
                    <span className="text-gray-500 text-xs">{tech.category}</span>
                  </button>
                ))}
                {filteredTechnologies.length > 15 && (
                  <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 border-t">
                    Showing 15 of {filteredTechnologies.length}. Keep typing to narrow down.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.includeTechnologies?.map((tech) => (
              <div
                key={tech}
                className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
              >
                <span>{tech}</span>
                <button
                  onClick={() => handleRemoveIncludeTech(tech)}
                  className="font-bold hover:text-red-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {filters.includeTechnologies && filters.includeTechnologies.length > 0 && (
            <div className="mt-2">
              <label className="inline-flex items-center">
                <input
                  type="checkbox"
                  checked={filters.requireAllIncluded || false}
                  onChange={(e) => setFilters({ ...filters, requireAllIncluded: e.target.checked })}
                  className="rounded"
                />
                <span className="ml-2 text-sm text-gray-700">Require ALL selected technologies (AND)</span>
              </label>
            </div>
          )}
        </div>

        {/* Exclude Technologies */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Exclude Technologies (Must NOT Have)</label>
          <div className="relative mb-2">
            <input
              type="text"
              placeholder="Type to search technologies to exclude... e.g., 'Intercom'"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              onChange={(e) => setTechSearch(e.target.value)}
              onFocus={(e) => {
                setShowTechDropdown(true);
                setTechSearch(e.currentTarget.value);
              }}
              onBlur={() => setTimeout(() => setShowTechDropdown(false), 200)}
            />
            {showTechDropdown && techSearch && filteredTechnologies.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                <div className="sticky top-0 bg-gray-50 px-3 py-2 border-b text-xs font-semibold text-gray-600">
                  {filteredTechnologies.length} results
                </div>
                {filteredTechnologies.slice(0, 15).map((tech) => (
                  <button
                    key={tech.id}
                    onClick={() => {
                      handleAddExcludeTech(tech.name);
                      setTechSearch('');
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-red-100 text-sm flex justify-between items-center"
                  >
                    <span>{tech.name}</span>
                    <span className="text-gray-500 text-xs">{tech.category}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.excludeTechnologies?.map((tech) => (
              <div
                key={tech}
                className="inline-flex items-center gap-2 px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm"
              >
                <span>{tech}</span>
                <button
                  onClick={() => handleRemoveExcludeTech(tech)}
                  className="font-bold hover:text-darkred-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Filters */}
      <div className="mb-6 p-4 bg-gray-50 rounded-md border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Technology Stack Stats</h3>
        <p className="text-sm text-gray-600 mb-4">💡 Filter companies by how many technologies they use (technology stack size)</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Technologies Used</label>
            <input
              type="number"
              min="0"
              value={filters.techCountMin || ''}
              onChange={(e) =>
                setFilters({ ...filters, techCountMin: e.target.value ? parseInt(e.target.value) : undefined })
              }
              placeholder="e.g., 5 for companies using 5+ technologies"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="mt-1 text-xs text-gray-500">Leave empty for no minimum</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Maximum Technologies Used</label>
            <input
              type="number"
              min="0"
              value={filters.techCountMax || ''}
              onChange={(e) =>
                setFilters({ ...filters, techCountMax: e.target.value ? parseInt(e.target.value) : undefined })
              }
              placeholder="e.g., 20 for companies using up to 20 technologies"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="mt-1 text-xs text-gray-500">Leave empty for no maximum</p>
          </div>
        </div>
        <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
          <p className="text-xs text-blue-800"><strong>Example:</strong> Set min=5 to find well-established companies with 5+ technologies in their stack</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button
          onClick={handleSearch}
          disabled={loading}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 font-medium transition"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
        <button
          onClick={handleReset}
          className="px-6 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 font-medium transition"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
