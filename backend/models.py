from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Float, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import ARRAY

Base = declarative_base()

class User(Base):
    """User model representing developers using the platform"""
    __tablename__ = 'users'
    
    id = Column(Integer, primary_key=True)
    github_id = Column(Integer, unique=True, nullable=False)
    username = Column(String(100), unique=True, nullable=False)
    email = Column(String(255))
    bio = Column(Text)
    location = Column(String(100))
    company = Column(String(100))
    blog = Column(String(255))
    hireable = Column(Boolean, default=False)
    public_repos = Column(Integer, default=0)
    public_gists = Column(Integer, default=0)
    followers = Column(Integer, default=0)
    following = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    skills = relationship("UserSkill", back_populates="user")
    repositories = relationship("Repository", back_populates="owner")
    issue_matches = relationship("IssueMatch", back_populates="user")

class UserSkill(Base):
    """User skills and expertise areas"""
    __tablename__ = 'user_skills'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    skill_name = Column(String(100), nullable=False)
    proficiency_level = Column(String(20), default='intermediate')  # beginner, intermediate, advanced, expert
    years_experience = Column(Float, default=0.0)
    confidence_score = Column(Float, default=0.5)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="skills")

class Repository(Base):
    """GitHub repository information"""
    __tablename__ = 'repos'
    
    id = Column(Integer, primary_key=True)
    github_id = Column(Integer, unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    description = Column(Text)
    language = Column(String(50))
    topics = Column(ARRAY(String))
    stars = Column(Integer, default=0)
    forks = Column(Integer, default=0)
    watchers = Column(Integer, default=0)
    open_issues = Column(Integer, default=0)
    size = Column(Integer, default=0)
    default_branch = Column(String(50))
    is_fork = Column(Boolean, default=False)
    is_archived = Column(Boolean, default=False)
    is_disabled = Column(Boolean, default=False)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
    pushed_at = Column(DateTime)
    owner_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    
    # Relationships
    owner = relationship("User", back_populates="repositories")
    issues = relationship("Issue", back_populates="repository")

class Issue(Base):
    """GitHub issue information"""
    __tablename__ = 'issues'
    
    id = Column(Integer, primary_key=True)
    github_id = Column(Integer, unique=True, nullable=False)
    repository_id = Column(Integer, ForeignKey('repos.id'), nullable=False)
    number = Column(Integer, nullable=False)
    title = Column(String(500), nullable=False)
    body = Column(Text)
    state = Column(String(20), default='open')  # open, closed
    locked = Column(Boolean, default=False)
    assignees = Column(ARRAY(String))
    labels = Column(ARRAY(String))
    milestone = Column(String(100))
    comments = Column(Integer, default=0)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)
    closed_at = Column(DateTime)
    author_association = Column(String(50))
    
    # ML Features
    difficulty = Column(String(20))  # easy, medium, hard
    good_first_issue = Column(Boolean, default=False)
    help_wanted = Column(Boolean, default=False)
    
    # Relationships
    repository = relationship("Repository", back_populates="issues")
    embeddings = relationship("IssueEmbedding", back_populates="issue", uselist=False)
    matches = relationship("IssueMatch", back_populates="issue")

class IssueEmbedding(Base):
    """Text embeddings for issues to enable similarity matching"""
    __tablename__ = 'issue_embeddings'
    
    id = Column(Integer, primary_key=True)
    issue_id = Column(Integer, ForeignKey('issues.id'), unique=True, nullable=False)
    embedding_vector = Column(ARRAY(Float), nullable=False)  # 384-dimensional vector from Sentence-BERT
    embedding_model = Column(String(100), default='all-MiniLM-L6-v2')
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    issue = relationship("Issue", back_populates="embeddings")

class UserEmbedding(Base):
    """Text embeddings for user profiles and skills"""
    __tablename__ = 'user_embeddings'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), unique=True, nullable=False)
    profile_embedding = Column(ARRAY(Float), nullable=False)
    skills_embedding = Column(ARRAY(Float), nullable=False)
    embedding_model = Column(String(100), default='all-MiniLM-L6-v2')
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User")

class IssueMatch(Base):
    """ML model predictions for user-issue matches"""
    __tablename__ = 'issue_matches'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    issue_id = Column(Integer, ForeignKey('issues.id'), nullable=False)
    match_score = Column(Float, nullable=False)  # 0.0 to 1.0
    relevance_score = Column(Float, nullable=False)  # 0.0 to 1.0
    difficulty_match = Column(Float, nullable=False)  # 0.0 to 1.0
    language_match = Column(Boolean, default=False)
    label_overlap = Column(ARRAY(String))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="issue_matches")
    issue = relationship("Issue", back_populates="matches")

class MLModel(Base):
    """Metadata about trained ML models"""
    __tablename__ = 'ml_models'
    
    id = Column(Integer, primary_key=True)
    model_name = Column(String(100), nullable=False)
    model_version = Column(String(20), nullable=False)
    model_type = Column(String(50), nullable=False)  # xgboost, lightgbm, etc.
    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1_score = Column(Float)
    training_date = Column(DateTime, default=datetime.utcnow)
    model_path = Column(String(255))
    hyperparameters = Column(JSON)
    feature_importance = Column(JSON)
