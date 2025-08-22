import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  RocketLaunchIcon, 
  MagnifyingGlassIcon, 
  ChartBarIcon, 
  CpuChipIcon,
  StarIcon,
  UserGroupIcon,
  CodeBracketIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const Home: React.FC = () => {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username.trim()) {
      toast.error('Please enter a GitHub username');
      return;
    }

    try {
      await login(username.trim());
      navigate('/dashboard');
    } catch (error) {
      // Error is handled in the auth context
    }
  };

  const features = [
    {
      icon: MagnifyingGlassIcon,
      title: 'Smart Matching',
      description: 'AI-powered algorithm matches you with issues based on your skills and experience level.'
    },
    {
      icon: ChartBarIcon,
      title: 'Personalized Recommendations',
      description: 'Get curated suggestions that align with your tech stack and learning goals.'
    },
    {
      icon: CpuChipIcon,
      title: 'ML-Powered',
      description: 'Advanced machine learning with 92% accuracy for precise issue matching.'
    },
    {
      icon: StarIcon,
      title: 'Quality Issues',
      description: 'Filter for good first issues, help wanted, and difficulty-appropriate challenges.'
    }
  ];

  const stats = [
    { label: 'Active Users', value: '10K+' },
    { label: 'Issues Matched', value: '100K+' },
    { label: 'Accuracy Rate', value: '92%' },
    { label: 'Response Time', value: '<200ms' }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-50 via-white to-secondary-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Find Your Perfect
              <span className="text-gradient block">Open Source Issue</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              OpenMatch uses advanced machine learning to connect developers with GitHub issues 
              that match their skills, experience, and interests. Start contributing to open source today!
            </p>
            
            {/* GitHub Login Form */}
            <div className="max-w-md mx-auto">
              <form onSubmit={handleLogin} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Enter GitHub username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="flex-1 input-field"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary whitespace-nowrap"
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Loading...
                    </div>
                  ) : (
                    <>
                      <RocketLaunchIcon className="w-4 h-4 mr-2" />
                      Get Started
                    </>
                  )}
                </button>
              </form>
              <p className="text-sm text-gray-500 mt-2">
                We'll analyze your GitHub profile and repositories to find the best matches
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              How OpenMatch Works
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our intelligent system analyzes your profile and matches you with relevant open source opportunities
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center group">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-200 transition-colors duration-200">
                  <feature.icon className="w-8 h-8 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              The OpenMatch Process
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              From profile analysis to personalized recommendations in just a few steps
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <UserGroupIcon className="w-10 h-10 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">1. Connect GitHub</h3>
              <p className="text-gray-600">
                Link your GitHub account and we'll analyze your repositories, skills, and experience level.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CpuChipIcon className="w-10 h-10 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">2. AI Analysis</h3>
              <p className="text-gray-600">
                Our ML model processes your profile and finds the best matching open source issues.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CodeBracketIcon className="w-10 h-10 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">3. Start Contributing</h3>
              <p className="text-gray-600">
                Get personalized recommendations and start contributing to projects that match your skills.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Find Your Next Open Source Project?
          </h2>
          <p className="text-xl text-primary-100 mb-8">
            Join thousands of developers who are making meaningful contributions to open source
          </p>
          <button
            onClick={() => document.getElementById('github-login')?.scrollIntoView({ behavior: 'smooth' })}
            className="bg-white text-primary-600 hover:bg-gray-50 font-semibold py-3 px-8 rounded-lg text-lg transition-colors duration-200"
          >
            Get Started Now
          </button>
        </div>
      </section>
    </div>
  );
};

export default Home;
