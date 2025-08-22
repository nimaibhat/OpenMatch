import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon,
  StarIcon,
  CodeBracketIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

interface Issue {
  id: number;
  title: string;
  body: string;
  labels: string[];
  difficulty: string;
  good_first_issue: boolean;
  help_wanted: boolean;
  created_at: string;
  repository: {
    name: string;
    full_name: string;
    language: string;
    stars: number;
    forks: number;
  };
}

const Search: React.FC = () => {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [goodFirstIssue, setGoodFirstIssue] = useState(false);
  const [helpWanted, setHelpWanted] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const languages = [
    'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust',
    'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Elixir', 'Clojure', 'Haskell'
  ];

  const difficulties = ['easy', 'medium', 'hard'];

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim()) {
      toast.error('Please enter a search query');
      return;
    }

    try {
      setLoading(true);
      setHasSearched(true);
      
      const params = new URLSearchParams({
        q: query.trim()
      });
      
      if (language) params.append('language', language);
      if (difficulty) params.append('difficulty', difficulty);
      if (goodFirstIssue) params.append('good_first_issue', 'true');
      if (helpWanted) params.append('help_wanted', 'true');
      
      const response = await axios.get(`/api/search?${params.toString()}`);
      
      if (response.data.success) {
        setIssues(response.data.issues);
        if (response.data.issues.length === 0) {
          toast.success('No issues found matching your criteria');
        } else {
          toast.success(`Found ${response.data.issues.length} issues`);
        }
      }
    } catch (error: any) {
      console.error('Search error:', error);
      if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else {
        toast.error('Failed to search issues');
      }
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setQuery('');
    setLanguage('');
    setDifficulty('');
    setGoodFirstIssue(false);
    setHelpWanted(false);
    setIssues([]);
    setHasSearched(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Search GitHub Issues
          </h1>
          <p className="text-gray-600">
            Find open source issues by keywords, language, difficulty, and more
          </p>
        </div>

        {/* Search Form */}
        <div className="card mb-8">
          <form onSubmit={handleSearch} className="space-y-6">
            {/* Search Query */}
            <div>
              <label htmlFor="query" className="block text-sm font-medium text-gray-700 mb-2">
                Search Query
              </label>
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  id="query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., authentication, bug fix, feature request"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Language Filter */}
              <div>
                <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-2">
                  Programming Language
                </label>
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="input-field"
                >
                  <option value="">Any Language</option>
                  {languages.map((lang) => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>

              {/* Difficulty Filter */}
              <div>
                <label htmlFor="difficulty" className="block text-sm font-medium text-gray-700 mb-2">
                  Difficulty Level
                </label>
                <select
                  id="difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="input-field"
                >
                  <option value="">Any Difficulty</option>
                  {difficulties.map((diff) => (
                    <option key={diff} value={diff} className="capitalize">
                      {diff}
                    </option>
                  ))}
                </select>
              </div>

              {/* Good First Issue Filter */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="goodFirstIssue"
                  checked={goodFirstIssue}
                  onChange={(e) => setGoodFirstIssue(e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <label htmlFor="goodFirstIssue" className="ml-2 text-sm font-medium text-gray-700">
                  Good First Issue
                </label>
              </div>

              {/* Help Wanted Filter */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="helpWanted"
                  checked={helpWanted}
                  onChange={(e) => setHelpWanted(e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <label htmlFor="helpWanted" className="ml-2 text-sm font-medium text-gray-700">
                  Help Wanted
                </label>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={clearFilters}
                className="btn-secondary"
              >
                Clear Filters
              </button>
              
              <button
                type="submit"
                disabled={loading}
                className="btn-primary"
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Searching...
                  </div>
                ) : (
                  <>
                    <MagnifyingGlassIcon className="w-4 h-4 mr-2" />
                    Search Issues
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Search Results */}
        {hasSearched && (
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Search Results
              </h2>
              {issues.length > 0 && (
                <span className="text-sm text-gray-500">
                  {issues.length} issue{issues.length !== 1 ? 's' : ''} found
                </span>
              )}
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Searching GitHub...</p>
              </div>
            ) : issues.length === 0 ? (
              <div className="text-center py-12">
                <MagnifyingGlassIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
                <p className="text-gray-600">
                  Try adjusting your search criteria or using different keywords.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {issues.map((issue) => (
                  <div key={issue.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-soft transition-shadow duration-200">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {issue.title}
                    </h3>
                    <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                      {issue.body || 'No description available'}
                    </p>
                    
                    {/* Repository Info */}
                    <div className="flex items-center text-sm text-gray-500 mb-3">
                      <span className="font-medium text-gray-700">
                        {issue.repository.full_name}
                      </span>
                      <span className="mx-2">•</span>
                      <span className="flex items-center">
                        <StarIcon className="w-4 h-4 mr-1" />
                        {issue.repository.stars}
                      </span>
                      <span className="mx-2">•</span>
                      <span className="flex items-center">
                        <CodeBracketIcon className="w-4 h-4 mr-1" />
                        {issue.repository.forks}
                      </span>
                    </div>
                    
                    {/* Labels */}
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      {issue.labels.map((label, index) => (
                        <span key={index} className="badge badge-secondary">
                          {label}
                        </span>
                      ))}
                      
                      {issue.good_first_issue && (
                        <span className="badge badge-success">Good First Issue</span>
                      )}
                      
                      {issue.help_wanted && (
                        <span className="badge badge-primary">Help Wanted</span>
                      )}
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm text-gray-500">
                        <ClockIcon className="w-4 h-4 mr-1" />
                        {formatDate(issue.created_at)}
                      </div>
                      
                      <a
                        href={`https://github.com/${issue.repository.full_name}/issues/${issue.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary text-sm"
                      >
                        Open on GitHub
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
