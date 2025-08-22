"""
GitHub API service for collecting repository and issue data
"""

import os
import time
import requests
from typing import List, Dict, Optional
from github import Github, GithubException
from config import config

class GitHubService:
    """Service for interacting with GitHub API"""
    
    def __init__(self):
        self.token = config['default'].GITHUB_TOKEN
        if not self.token:
            raise ValueError("GitHub token not found in environment variables")
        
        self.github = Github(self.token)
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'token {self.token}',
            'Accept': 'application/vnd.github.v3+json'
        })
        
        # Rate limiting
        self.rate_limit = self.github.get_rate_limit()
        self.requests_per_hour = config['default'].REQUESTS_PER_HOUR
    
    def get_user_info(self, username: str) -> Optional[Dict]:
        """Get user information from GitHub"""
        try:
            user = self.github.get_user(username)
            return {
                'github_id': user.id,
                'username': user.login,
                'email': user.email,
                'bio': user.bio,
                'location': user.location,
                'company': user.company,
                'blog': user.blog,
                'hireable': user.hireable,
                'public_repos': user.public_repos,
                'public_gists': user.public_gists,
                'followers': user.followers,
                'following': user.following,
                'created_at': user.created_at,
                'updated_at': user.updated_at
            }
        except GithubException as e:
            print(f"Error fetching user {username}: {e}")
            return None
    
    def get_user_repositories(self, username: str, max_repos: int = None) -> List[Dict]:
        """Get user repositories from GitHub"""
        try:
            user = self.github.get_user(username)
            max_repos = max_repos or config['default'].MAX_REPOS_PER_USER
            
            repos = []
            for repo in user.get_repos()[:max_repos]:
                if not repo.fork and not repo.archived:
                    repo_data = {
                        'github_id': repo.id,
                        'name': repo.name,
                        'full_name': repo.full_name,
                        'description': repo.description,
                        'language': repo.language,
                        'topics': list(repo.get_topics()),
                        'stars': repo.stargazers_count,
                        'forks': repo.forks_count,
                        'watchers': repo.watchers_count,
                        'open_issues': repo.open_issues_count,
                        'size': repo.size,
                        'default_branch': repo.default_branch,
                        'is_fork': repo.fork,
                        'is_archived': repo.archived,
                        'is_disabled': repo.disabled,
                        'created_at': repo.created_at,
                        'updated_at': repo.updated_at,
                        'pushed_at': repo.pushed_at
                    }
                    repos.append(repo_data)
                
                # Rate limiting check
                if len(repos) % 10 == 0:
                    self._check_rate_limit()
            
            return repos
            
        except GithubException as e:
            print(f"Error fetching repositories for {username}: {e}")
            return []
    
    def get_repository_issues(self, repo_full_name: str, max_issues: int = None) -> List[Dict]:
        """Get repository issues from GitHub"""
        try:
            repo = self.github.get_repo(repo_full_name)
            max_issues = max_issues or config['default'].MAX_ISSUES_PER_REPO
            
            issues = []
            for issue in repo.get_issues(state='open')[:max_issues]:
                # Skip pull requests
                if issue.pull_request:
                    continue
                
                issue_data = {
                    'github_id': issue.id,
                    'number': issue.number,
                    'title': issue.title,
                    'body': issue.body,
                    'state': issue.state,
                    'locked': issue.locked,
                    'assignees': [assignee.login for assignee in issue.assignees],
                    'labels': [label.name for label in issue.labels],
                    'milestone': issue.milestone.title if issue.milestone else None,
                    'comments': issue.comments,
                    'created_at': issue.created_at,
                    'updated_at': issue.updated_at,
                    'closed_at': issue.closed_at,
                    'author_association': issue.author_association,
                    'difficulty': self._infer_difficulty(issue.labels),
                    'good_first_issue': any('good first issue' in label.name.lower() for label in issue.labels),
                    'help_wanted': any('help wanted' in label.name.lower() for label in issue.labels)
                }
                issues.append(issue_data)
                
                # Rate limiting check
                if len(issues) % 20 == 0:
                    self._check_rate_limit()
            
            return issues
            
        except GithubException as e:
            print(f"Error fetching issues for {repo_full_name}: {e}")
            return []
    
    def search_issues(self, query: str, language: str = None, labels: List[str] = None, 
                     max_results: int = 100) -> List[Dict]:
        """Search for issues using GitHub search API"""
        try:
            # Build search query
            search_query = f"is:issue is:open {query}"
            if language:
                search_query += f" language:{language}"
            if labels:
                for label in labels:
                    search_query += f" label:\"{label}\""
            
            issues = self.github.search_issues(query=search_query, sort='updated', order='desc')
            
            results = []
            for issue in issues[:max_results]:
                repo_name = issue.repository.full_name
                issue_data = {
                    'github_id': issue.id,
                    'number': issue.number,
                    'title': issue.title,
                    'body': issue.body,
                    'state': issue.state,
                    'locked': issue.locked,
                    'labels': [label.name for label in issue.labels],
                    'created_at': issue.created_at,
                    'updated_at': issue.updated_at,
                    'repository': {
                        'name': issue.repository.name,
                        'full_name': repo_name,
                        'language': issue.repository.language,
                        'stars': issue.repository.stargazers_count,
                        'forks': issue.repository.forks_count
                    },
                    'difficulty': self._infer_difficulty(issue.labels),
                    'good_first_issue': any('good first issue' in label.name.lower() for label in issue.labels),
                    'help_wanted': any('help wanted' in label.name.lower() for label in issue.labels)
                }
                results.append(issue_data)
                
                # Rate limiting check
                if len(results) % 20 == 0:
                    self._check_rate_limit()
            
            return results
            
        except GithubException as e:
            print(f"Error searching issues: {e}")
            return []
    
    def _infer_difficulty(self, labels: List) -> str:
        """Infer issue difficulty from labels"""
        label_names = [label.name.lower() for label in labels]
        
        if any('easy' in name or 'beginner' in name for name in label_names):
            return 'easy'
        elif any('hard' in name or 'expert' in name for name in label_names):
            return 'hard'
        else:
            return 'medium'
    
    def _check_rate_limit(self):
        """Check and handle rate limiting"""
        try:
            rate_limit = self.github.get_rate_limit()
            remaining = rate_limit.core.remaining
            
            if remaining < 10:
                reset_time = rate_limit.core.reset
                wait_time = (reset_time - time.time()) + 60  # Add 1 minute buffer
                
                if wait_time > 0:
                    print(f"Rate limit approaching. Waiting {wait_time:.0f} seconds...")
                    time.sleep(wait_time)
                    
        except Exception as e:
            print(f"Error checking rate limit: {e}")
            time.sleep(60)  # Default wait time
    
    def get_trending_repositories(self, language: str = None, since: str = 'weekly') -> List[Dict]:
        """Get trending repositories (using GitHub's trending page data)"""
        try:
            # Note: GitHub doesn't have an official API for trending repos
            # This is a simplified implementation
            url = "https://github.com/trending"
            if language:
                url += f"/{language}"
            url += f"?since={since}"
            
            response = self.session.get(url)
            if response.status_code == 200:
                # Parse HTML to extract trending repos
                # This is a simplified approach - in production you might want to use a proper HTML parser
                return []
            else:
                return []
                
        except Exception as e:
            print(f"Error fetching trending repositories: {e}")
            return []
