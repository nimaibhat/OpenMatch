"""
OpenMatch Flask Application
Main API server for issue matching and user management
"""

import os
import json
from datetime import datetime
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
from werkzeug.security import generate_password_hash, check_password_hash
from jose import jwt
import uuid

from config import config
from models import Base, User, UserSkill, Repository, Issue, IssueEmbedding, IssueMatch
from services.github_service import GitHubService
from services.ml_service import MLService

# Initialize Flask app
app = Flask(__name__)
app.config.from_object(config['default'])

# Enable CORS
CORS(app, supports_credentials=True)

# Initialize database
engine = create_engine(app.config['SQLALCHEMY_DATABASE_URI'])
Base.metadata.create_all(engine)
Session = sessionmaker(bind=engine)

# Initialize services
try:
    github_service = GitHubService()
    ml_service = MLService()
except Exception as e:
    print(f"Warning: Could not initialize services: {e}")
    github_service = None
    ml_service = None

@app.route('/')
def index():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'OpenMatch API',
        'version': '1.0.0',
        'timestamp': datetime.utcnow().isoformat()
    })

@app.route('/api/auth/github', methods=['POST'])
def github_auth():
    """GitHub OAuth authentication"""
    try:
        data = request.get_json()
        username = data.get('username')
        
        if not username:
            return jsonify({'error': 'Username is required'}), 400
        
        if not github_service:
            return jsonify({'error': 'GitHub service not available'}), 503
        
        # Get user info from GitHub
        user_info = github_service.get_user_info(username)
        if not user_info:
            return jsonify({'error': 'User not found on GitHub'}), 404
        
        # Get user repositories
        repositories = github_service.get_user_repositories(username)
        user_info['repositories'] = repositories
        
        # Check if user exists in database
        db_session = Session()
        existing_user = db_session.query(User).filter_by(github_id=user_info['github_id']).first()
        
        if existing_user:
            # Update existing user
            for key, value in user_info.items():
                if hasattr(existing_user, key) and key != 'id':
                    setattr(existing_user, key, value)
            existing_user.updated_at = datetime.utcnow()
            user = existing_user
        else:
            # Create new user
            user = User(**user_info)
            db_session.add(user)
        
        db_session.commit()
        
        # Generate session token
        session_token = str(uuid.uuid4())
        session['user_id'] = user.id
        session['username'] = user.username
        
        # Get user skills (infer from repositories)
        skills = infer_user_skills(repositories)
        for skill_data in skills:
            skill = UserSkill(
                user_id=user.id,
                skill_name=skill_data['skill_name'],
                proficiency_level=skill_data['proficiency_level'],
                years_experience=skill_data['years_experience']
            )
            db_session.add(skill)
        
        db_session.commit()
        db_session.close()
        
        return jsonify({
            'success': True,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'bio': user.bio,
                'location': user.location,
                'company': user.company,
                'public_repos': user.public_repos,
                'followers': user.followers,
                'following': user.following
            },
            'session_token': session_token
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/match', methods=['POST'])
def match_issues():
    """Get personalized issue recommendations for a user"""
    try:
        data = request.get_json()
        user_id = data.get('user_id')
        
        if not user_id:
            return jsonify({'error': 'User ID is required'}), 400
        
        db_session = Session()
        
        # Get user data
        user = db_session.query(User).filter_by(id=user_id).first()
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get user skills
        skills = db_session.query(UserSkill).filter_by(user_id=user_id).all()
        user_data = {
            'id': user.id,
            'username': user.username,
            'bio': user.bio,
            'company': user.company,
            'skills': [{'skill_name': s.skill_name, 'proficiency_level': s.proficiency_level, 
                       'years_experience': s.years_experience} for s in skills],
            'repositories': [],
            'followers': user.followers
        }
        
        # Get user repositories
        repos = db_session.query(Repository).filter_by(owner_id=user_id).all()
        for repo in repos:
            user_data['repositories'].append({
                'language': repo.language,
                'stars': repo.stars,
                'forks': repo.forks
            })
        
        # Get all open issues
        issues = db_session.query(Issue).filter_by(state='open').limit(100).all()
        
        # Calculate match scores
        matches = []
        for issue in issues:
            # Get repository info
            repo = db_session.query(Repository).filter_by(id=issue.repository_id).first()
            
            issue_data = {
                'id': issue.id,
                'title': issue.title,
                'body': issue.body,
                'labels': issue.labels or [],
                'difficulty': issue.difficulty,
                'good_first_issue': issue.good_first_issue,
                'help_wanted': issue.help_wanted,
                'created_at': issue.created_at.isoformat() if issue.created_at else None,
                'repository': {
                    'name': repo.name,
                    'full_name': repo.full_name,
                    'language': repo.language,
                    'stars': repo.stars,
                    'forks': repo.forks
                }
            }
            
            # Calculate match score
            if ml_service:
                match_score = ml_service.predict_match(user_data, issue_data)
            else:
                match_score = 0.5  # Default score
            
            matches.append({
                'issue': issue_data,
                'match_score': match_score
            })
        
        # Sort by match score
        matches.sort(key=lambda x: x['match_score'], reverse=True)
        
        db_session.close()
        
        return jsonify({
            'success': True,
            'matches': matches[:20],  # Return top 20 matches
            'total_issues': len(issues)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/search', methods=['GET'])
def search_issues():
    """Search for issues by keywords, language, and labels"""
    try:
        query = request.args.get('q', '')
        language = request.args.get('language')
        labels = request.args.get('labels', '').split(',') if request.args.get('labels') else []
        difficulty = request.args.get('difficulty')
        good_first_issue = request.args.get('good_first_issue', 'false').lower() == 'true'
        
        if not github_service:
            return jsonify({'error': 'GitHub service not available'}), 503
        
        # Search GitHub for issues
        search_results = github_service.search_issues(
            query=query,
            language=language,
            labels=labels,
            max_results=50
        )
        
        # Filter results
        filtered_results = []
        for issue in search_results:
            # Apply filters
            if difficulty and issue.get('difficulty') != difficulty:
                continue
            if good_first_issue and not issue.get('good_first_issue'):
                continue
            
            filtered_results.append(issue)
        
        return jsonify({
            'success': True,
            'issues': filtered_results,
            'total_results': len(filtered_results)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<int:user_id>/profile', methods=['GET'])
def get_user_profile(user_id):
    """Get user profile information"""
    try:
        db_session = Session()
        
        user = db_session.query(User).filter_by(id=user_id).first()
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get user skills
        skills = db_session.query(UserSkill).filter_by(user_id=user_id).all()
        
        # Get user repositories
        repos = db_session.query(Repository).filter_by(owner_id=user_id).all()
        
        profile = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'bio': user.bio,
            'location': user.location,
            'company': user.company,
            'blog': user.blog,
            'hireable': user.hireable,
            'public_repos': user.public_repos,
            'followers': user.followers,
            'following': user.following,
            'created_at': user.created_at.isoformat() if user.created_at else None,
            'skills': [{'skill_name': s.skill_name, 'proficiency_level': s.proficiency_level, 
                       'years_experience': s.years_experience, 'confidence_score': s.confidence_score} for s in skills],
            'repositories': [{'name': r.name, 'full_name': r.full_name, 'language': r.language, 
                            'stars': r.stars, 'forks': r.forks, 'description': r.description} for r in repos]
        }
        
        db_session.close()
        
        return jsonify({
            'success': True,
            'profile': profile
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<int:user_id>/skills', methods=['PUT'])
def update_user_skills(user_id):
    """Update user skills"""
    try:
        data = request.get_json()
        skills_data = data.get('skills', [])
        
        db_session = Session()
        
        # Verify user exists
        user = db_session.query(User).filter_by(id=user_id).first()
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Remove existing skills
        db_session.query(UserSkill).filter_by(user_id=user_id).delete()
        
        # Add new skills
        for skill_data in skills_data:
            skill = UserSkill(
                user_id=user_id,
                skill_name=skill_data['skill_name'],
                proficiency_level=skill_data.get('proficiency_level', 'intermediate'),
                years_experience=skill_data.get('years_experience', 0.0),
                confidence_score=skill_data.get('confidence_score', 0.5)
            )
            db_session.add(skill)
        
        db_session.commit()
        db_session.close()
        
        return jsonify({
            'success': True,
            'message': 'Skills updated successfully'
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/collect/github', methods=['POST'])
def collect_github_data():
    """Collect data from GitHub for training"""
    try:
        data = request.get_json()
        usernames = data.get('usernames', [])
        
        if not github_service:
            return jsonify({'error': 'GitHub service not available'}), 503
        
        if not usernames:
            return jsonify({'error': 'At least one username is required'}), 400
        
        collected_data = []
        
        for username in usernames[:5]:  # Limit to 5 users per request
            try:
                # Get user info
                user_info = github_service.get_user_info(username)
                if not user_info:
                    continue
                
                # Get repositories
                repositories = github_service.get_user_repositories(username)
                user_info['repositories'] = repositories
                
                # Get issues from repositories
                all_issues = []
                for repo in repositories[:10]:  # Limit to 10 repos per user
                    issues = github_service.get_repository_issues(repo['full_name'])
                    all_issues.extend(issues)
                
                collected_data.append({
                    'user': user_info,
                    'repositories': repositories,
                    'issues': all_issues
                })
                
            except Exception as e:
                print(f"Error collecting data for {username}: {e}")
                continue
        
        return jsonify({
            'success': True,
            'collected_data': collected_data,
            'total_users': len(collected_data)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/ml/train', methods=['POST'])
def train_ml_model():
    """Train the ML model with collected data"""
    try:
        if not ml_service:
            return jsonify({'error': 'ML service not available'}), 503
        
        # This would typically use collected training data
        # For now, we'll use dummy data
        training_data = [
            # (user_data, issue_data, label)
            # This would be populated with real data from the database
        ]
        
        if not training_data:
            return jsonify({'error': 'No training data available'}), 400
        
        # Train the model
        results = ml_service.train_model(training_data)
        
        return jsonify({
            'success': True,
            'training_results': results
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def infer_user_skills(repositories):
    """Infer user skills from repositories"""
    skills = {}
    
    for repo in repositories:
        language = repo.get('language')
        if language:
            if language not in skills:
                skills[language] = {'count': 0, 'total_stars': 0}
            skills[language]['count'] += 1
            skills[language]['total_stars'] += repo.get('stars', 0)
    
    # Convert to skill objects
    skill_list = []
    for lang, data in skills.items():
        # Determine proficiency based on repo count and stars
        if data['count'] >= 5 or data['total_stars'] >= 100:
            proficiency = 'advanced'
            years = 5.0
        elif data['count'] >= 2 or data['total_stars'] >= 20:
            proficiency = 'intermediate'
            years = 2.0
        else:
            proficiency = 'beginner'
            years = 0.5
        
        skill_list.append({
            'skill_name': lang,
            'proficiency_level': proficiency,
            'years_experience': years
        })
    
    return skill_list

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
