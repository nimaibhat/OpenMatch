import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  StarIcon, 
  EyeIcon, 
  CodeBracketIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ChartBarIcon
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

interface IssueMatch {
  issue: Issue;
  match_score: number;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<IssueMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalIssues: 0,
    averageScore: 0,
    topMatches: 0
  });

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    
    fetchMatches();
  }, [user, navigate]);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const response = await axios.post('/api/match', { user_id: user?.id });
      
      if (response.data.success) {
        setMatches(response.data.matches);
        setStats({
          totalIssues: response.data.total_issues,
          averageScore: response.data.matches.reduce((acc: number, match: IssueMatch) => acc + match.match_score, 0) / response.data.matches.length,
          topMatches: response.data.matches.filter((m: IssueMatch) => m.match_score > 0.8).length
        });
      }
    } catch (error: any) {
      console.error('Error fetching matches:', error);
      toast.error('Failed to load issue matches');
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'badge-success';
      case 'medium':
        return 'badge-warning';
      case 'hard':
        return 'badge-danger';
      default:
        return 'badge-secondary';
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return <CheckCircleIcon className="w-4 h-4" />;
      case 'medium':
        return <ExclamationTriangleIcon className="w-4 h-4" />;
      case 'hard':
        return <ExclamationTriangleIcon className="w-4 h-4" />;
      default:
        return <CodeBracketIcon className="w-4 h-4" />;
    }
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

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user.username}! 👋
          </h1>
          <p className="text-gray-600">
            Here are your personalized open source issue recommendations
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                <CodeBracketIcon className="w-6 h-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Issues</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalIssues}</p>
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-success-100 rounded-lg flex items-center justify-center">
                <StarIcon className="w-6 h-6 text-success-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Top Matches</p>
                <p className="text-2xl font-bold text-gray-900">{stats.topMatches}</p>
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-warning-100 rounded-lg flex items-center justify-center">
                <ChartBarIcon className="w-6 h-6 text-warning-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Match Score</p>
                <p className="text-2xl font-bold text-gray-900">
                  {(stats.averageScore * 100).toFixed(0)}%
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Matches Section */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              Recommended Issues
            </h2>
            <button
              onClick={fetchMatches}
              disabled={loading}
              className="btn-secondary text-sm"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Finding your perfect matches...</p>
            </div>
          ) : matches.length === 0 ? (
            <div className="text-center py-12">
              <CodeBracketIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No matches found</h3>
              <p className="text-gray-600 mb-4">
                We couldn't find any issues that match your current profile.
              </p>
              <button
                onClick={fetchMatches}
                className="btn-primary"
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {matches.map((match, index) => (
                <div key={match.issue.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-soft transition-shadow duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {match.issue.title}
                      </h3>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                        {match.issue.body || 'No description available'}
                      </p>
                      
                      {/* Repository Info */}
                      <div className="flex items-center text-sm text-gray-500 mb-3">
                        <span className="font-medium text-gray-700">
                          {match.issue.repository.full_name}
                        </span>
                        <span className="mx-2">•</span>
                        <span className="flex items-center">
                          <StarIcon className="w-4 h-4 mr-1" />
                          {match.issue.repository.stars}
                        </span>
                        <span className="mx-2">•</span>
                        <span className="flex items-center">
                          <CodeBracketIcon className="w-4 h-4 mr-1" />
                          {match.issue.repository.forks}
                        </span>
                      </div>
                    </div>
                    
                    {/* Match Score */}
                    <div className="ml-4 text-right">
                      <div className="text-2xl font-bold text-primary-600">
                        {(match.match_score * 100).toFixed(0)}%
                      </div>
                      <div className="text-sm text-gray-500">Match</div>
                    </div>
                  </div>
                  
                  {/* Labels and Metadata */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {match.issue.labels.map((label, labelIndex) => (
                      <span key={labelIndex} className="badge badge-secondary">
                        {label}
                      </span>
                    ))}
                    
                    <span className={`badge ${getDifficultyColor(match.issue.difficulty)} flex items-center`}>
                      {getDifficultyIcon(match.issue.difficulty)}
                      <span className="ml-1 capitalize">{match.issue.difficulty}</span>
                    </span>
                    
                    {match.issue.good_first_issue && (
                      <span className="badge badge-success">Good First Issue</span>
                    )}
                    
                    {match.issue.help_wanted && (
                      <span className="badge badge-primary">Help Wanted</span>
                    )}
                  </div>
                  
                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-500">
                      <ClockIcon className="w-4 h-4 mr-1" />
                      {formatDate(match.issue.created_at)}
                    </div>
                    
                    <div className="flex space-x-2">
                      <button className="btn-secondary text-sm">
                        View Details
                      </button>
                      <a
                        href={`https://github.com/${match.issue.repository.full_name}/issues/${match.issue.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary text-sm"
                      >
                        Open on GitHub
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
