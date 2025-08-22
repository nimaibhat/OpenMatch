import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    """Base configuration class"""
    SECRET_KEY = os.environ.get('FLASK_SECRET_KEY') or 'dev-secret-key-change-in-production'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'postgresql://localhost/openmatch'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # GitHub API Configuration
    GITHUB_TOKEN = os.environ.get('GITHUB_TOKEN')
    GITHUB_API_BASE = 'https://api.github.com'
    
    # ML Model Configuration
    MODEL_PATH = 'models/matching_model.pkl'
    EMBEDDING_MODEL = 'sentence-transformers/all-MiniLM-L6-v2'
    
    # Data Collection Settings
    MAX_REPOS_PER_USER = 100
    MAX_ISSUES_PER_REPO = 500
    BATCH_SIZE = 30
    
    # Caching
    CACHE_TIMEOUT = 3600  # 1 hour
    
    # Rate Limiting
    REQUESTS_PER_HOUR = 5000

class DevelopmentConfig(Config):
    """Development configuration"""
    DEBUG = True
    TESTING = False

class ProductionConfig(Config):
    """Production configuration"""
    DEBUG = False
    TESTING = False

class TestingConfig(Config):
    """Testing configuration"""
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'postgresql://localhost/openmatch_test'

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}
