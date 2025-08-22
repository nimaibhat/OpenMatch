"""
Machine Learning service for issue matching
Handles text embeddings and ML model inference
"""

import os
import pickle
import numpy as np
import pandas as pd
from typing import List, Dict, Tuple, Optional
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
import xgboost as xgb
import lightgbm as lgb
from config import config

class MLService:
    """Machine Learning service for issue matching"""
    
    def __init__(self):
        self.embedding_model = SentenceTransformer(config['default'].EMBEDDING_MODEL)
        self.matching_model = None
        self.model_path = config['default'].MODEL_PATH
        
        # Load pre-trained model if it exists
        self._load_model()
    
    def generate_embeddings(self, texts: List[str]) -> np.ndarray:
        """Generate embeddings for a list of texts using Sentence-BERT"""
        try:
            embeddings = self.embedding_model.encode(texts, convert_to_tensor=False)
            return embeddings
        except Exception as e:
            print(f"Error generating embeddings: {e}")
            # Return random embeddings as fallback
            return np.random.rand(len(texts), 384)
    
    def generate_user_embedding(self, user_data: Dict) -> np.ndarray:
        """Generate embedding for user profile and skills"""
        try:
            # Combine user bio, skills, and other relevant text
            user_texts = []
            
            if user_data.get('bio'):
                user_texts.append(user_data['bio'])
            
            if user_data.get('company'):
                user_texts.append(f"Company: {user_data['company']}")
            
            if user_data.get('skills'):
                skills_text = ", ".join([f"{skill['skill_name']} ({skill['proficiency_level']})" 
                                       for skill in user_data['skills']])
                user_texts.append(f"Skills: {skills_text}")
            
            if user_data.get('repositories'):
                repo_languages = [repo.get('language') for repo in user_data['repositories'] if repo.get('language')]
                if repo_languages:
                    user_texts.append(f"Languages: {', '.join(set(repo_languages))}")
            
            # Combine all text
            combined_text = " ".join(user_texts) if user_texts else "developer"
            
            # Generate embedding
            embedding = self.generate_embeddings([combined_text])
            return embedding[0]
            
        except Exception as e:
            print(f"Error generating user embedding: {e}")
            return np.random.rand(384)
    
    def generate_issue_embedding(self, issue_data: Dict) -> np.ndarray:
        """Generate embedding for issue text"""
        try:
            # Combine issue title and body
            issue_texts = []
            
            if issue_data.get('title'):
                issue_texts.append(issue_data['title'])
            
            if issue_data.get('body'):
                issue_texts.append(issue_data['body'])
            
            if issue_data.get('labels'):
                labels_text = ", ".join(issue_data['labels'])
                issue_texts.append(f"Labels: {labels_text}")
            
            # Combine all text
            combined_text = " ".join(issue_texts) if issue_texts else "issue"
            
            # Generate embedding
            embedding = self.generate_embeddings([combined_text])
            return embedding[0]
            
        except Exception as e:
            print(f"Error generating issue embedding: {e}")
            return np.random.rand(384)
    
    def extract_features(self, user_embedding: np.ndarray, issue_embedding: np.ndarray, 
                        user_data: Dict, issue_data: Dict) -> np.ndarray:
        """Extract features for ML model"""
        try:
            features = []
            
            # Text similarity (cosine similarity between embeddings)
            similarity = cosine_similarity([user_embedding], [issue_embedding])[0][0]
            features.append(similarity)
            
            # Language match
            user_languages = set()
            if user_data.get('repositories'):
                user_languages = {repo.get('language') for repo in user_data['repositories'] if repo.get('language')}
            
            issue_language = issue_data.get('repository', {}).get('language')
            language_match = 1.0 if issue_language in user_languages else 0.0
            features.append(language_match)
            
            # Label overlap
            user_skill_names = {skill['skill_name'].lower() for skill in user_data.get('skills', [])}
            issue_labels = {label.lower() for label in issue_data.get('labels', [])}
            
            # Check for skill-label matches
            skill_label_overlap = len(user_skill_names.intersection(issue_labels))
            features.append(skill_label_overlap)
            
            # Good first issue match
            good_first_issue = 1.0 if issue_data.get('good_first_issue') else 0.0
            features.append(good_first_issue)
            
            # Help wanted match
            help_wanted = 1.0 if issue_data.get('help_wanted') else 0.0
            features.append(help_wanted)
            
            # Difficulty match
            user_avg_experience = np.mean([skill.get('years_experience', 0) for skill in user_data.get('skills', [])])
            difficulty_scores = {'easy': 1.0, 'medium': 2.0, 'hard': 3.0}
            issue_difficulty = difficulty_scores.get(issue_data.get('difficulty', 'medium'), 2.0)
            
            # Simple difficulty matching logic
            if user_avg_experience < 1.0:
                difficulty_match = 1.0 if issue_difficulty == 1.0 else 0.5
            elif user_avg_experience < 3.0:
                difficulty_match = 1.0 if issue_difficulty <= 2.0 else 0.7
            else:
                difficulty_match = 1.0  # Experienced users can handle any difficulty
            features.append(difficulty_match)
            
            # Repository popularity
            repo_stars = issue_data.get('repository', {}).get('stars', 0)
            repo_forks = issue_data.get('repository', {}).get('forks', 0)
            
            # Normalize popularity scores
            stars_score = min(repo_stars / 1000, 1.0)  # Cap at 1000 stars
            forks_score = min(repo_forks / 100, 1.0)   # Cap at 100 forks
            features.extend([stars_score, forks_score])
            
            # User activity level
            user_repos_count = len(user_data.get('repositories', []))
            user_followers = user_data.get('followers', 0)
            
            # Normalize user activity
            repos_score = min(user_repos_count / 50, 1.0)  # Cap at 50 repos
            followers_score = min(user_followers / 500, 1.0)  # Cap at 500 followers
            features.extend([repos_score, followers_score])
            
            return np.array(features)
            
        except Exception as e:
            print(f"Error extracting features: {e}")
            # Return default features
            return np.array([0.5, 0.0, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0, 0.0])
    
    def train_model(self, training_data: List[Tuple[Dict, Dict, int]]) -> Dict:
        """Train the matching model"""
        try:
            print("Training matching model...")
            
            # Prepare training data
            X = []
            y = []
            
            for user_data, issue_data, label in training_data:
                # Generate embeddings
                user_embedding = self.generate_user_embedding(user_data)
                issue_embedding = self.generate_issue_embedding(issue_data)
                
                # Extract features
                features = self.extract_features(user_embedding, issue_embedding, user_data, issue_data)
                
                X.append(features)
                y.append(label)
            
            X = np.array(X)
            y = np.array(y)
            
            # Split data
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
            
            # Train multiple models
            models = {
                'gradient_boosting': GradientBoostingClassifier(n_estimators=100, random_state=42),
                'xgboost': xgb.XGBClassifier(n_estimators=100, random_state=42),
                'lightgbm': lgb.LGBMClassifier(n_estimators=100, random_state=42)
            }
            
            best_model = None
            best_score = 0
            results = {}
            
            for name, model in models.items():
                print(f"Training {name}...")
                model.fit(X_train, y_train)
                
                # Predictions
                y_pred = model.predict(X_test)
                
                # Metrics
                accuracy = accuracy_score(y_test, y_pred)
                precision = precision_score(y_test, y_pred, zero_division=0)
                recall = recall_score(y_test, y_pred, zero_division=0)
                f1 = f1_score(y_test, y_pred, zero_division=0)
                
                results[name] = {
                    'accuracy': accuracy,
                    'precision': precision,
                    'recall': recall,
                    'f1_score': f1
                }
                
                print(f"{name} - Accuracy: {accuracy:.3f}, F1: {f1:.3f}")
                
                # Select best model
                if f1 > best_score:
                    best_score = f1
                    best_model = model
            
            # Save best model
            self.matching_model = best_model
            self._save_model()
            
            print(f"Best model selected with F1 score: {best_score:.3f}")
            
            return {
                'best_model': type(best_model).__name__,
                'best_f1_score': best_score,
                'all_results': results
            }
            
        except Exception as e:
            print(f"Error training model: {e}")
            return {}
    
    def predict_match(self, user_data: Dict, issue_data: Dict) -> float:
        """Predict match score between user and issue"""
        try:
            if self.matching_model is None:
                # Return default score based on simple heuristics
                return self._simple_match_score(user_data, issue_data)
            
            # Generate embeddings
            user_embedding = self.generate_user_embedding(user_data)
            issue_embedding = self.generate_issue_embedding(issue_data)
            
            # Extract features
            features = self.extract_features(user_embedding, issue_embedding, user_data, issue_data)
            
            # Make prediction
            prediction = self.matching_model.predict_proba([features])[0]
            
            # Return probability of positive class (match)
            return prediction[1] if len(prediction) > 1 else prediction[0]
            
        except Exception as e:
            print(f"Error predicting match: {e}")
            return self._simple_match_score(user_data, issue_data)
    
    def _simple_match_score(self, user_data: Dict, issue_data: Dict) -> float:
        """Simple heuristic-based matching when ML model is not available"""
        score = 0.5  # Base score
        
        # Language match
        user_languages = set()
        if user_data.get('repositories'):
            user_languages = {repo.get('language') for repo in user_data['repositories'] if repo.get('language')}
        
        issue_language = issue_data.get('repository', {}).get('language')
        if issue_language in user_languages:
            score += 0.2
        
        # Good first issue for beginners
        if issue_data.get('good_first_issue'):
            user_experience = np.mean([skill.get('years_experience', 0) for skill in user_data.get('skills', [])])
            if user_experience < 2.0:
                score += 0.1
        
        # Help wanted bonus
        if issue_data.get('help_wanted'):
            score += 0.1
        
        return min(score, 1.0)
    
    def _load_model(self):
        """Load pre-trained model from disk"""
        try:
            if os.path.exists(self.model_path):
                with open(self.model_path, 'rb') as f:
                    self.matching_model = pickle.load(f)
                print(f"Model loaded from {self.model_path}")
        except Exception as e:
            print(f"Error loading model: {e}")
    
    def _save_model(self):
        """Save trained model to disk"""
        try:
            os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
            with open(self.model_path, 'wb') as f:
                pickle.dump(self.matching_model, f)
            print(f"Model saved to {self.model_path}")
        except Exception as e:
            print(f"Error saving model: {e}")
