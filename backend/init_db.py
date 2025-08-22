#!/usr/bin/env python3
"""
Database initialization script for OpenMatch
Creates all tables and populates with sample data
"""

import os
import sys
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Base
from config import config

def init_database():
    """Initialize the database with all tables"""
    try:
        # Get configuration
        env = os.environ.get('FLASK_ENV', 'development')
        app_config = config[env]
        
        # Create database engine
        engine = create_engine(app_config.SQLALCHEMY_DATABASE_URI)
        
        print(f"Connecting to database: {app_config.SQLALCHEMY_DATABASE_URI}")
        
        # Create all tables
        print("Creating database tables...")
        Base.metadata.create_all(engine)
        
        print("✅ Database tables created successfully!")
        
        # Create session factory
        Session = sessionmaker(bind=engine)
        session = Session()
        
        # Add sample data
        print("Adding sample data...")
        add_sample_data(session)
        
        session.close()
        print("✅ Sample data added successfully!")
        print("🎉 Database initialization complete!")
        
    except Exception as e:
        print(f"❌ Error initializing database: {e}")
        sys.exit(1)

def add_sample_data(session):
    """Add sample data to the database"""
    from models import User, UserSkill, Repository, Issue, IssueEmbedding
    
    # Sample user
    user = User(
        github_id=12345,
        username="sample_dev",
        email="dev@example.com",
        bio="Full-stack developer passionate about open source",
        location="San Francisco, CA",
        company="Tech Corp",
        public_repos=25,
        followers=150,
        following=100
    )
    session.add(user)
    session.flush()  # Get the user ID
    
    # Sample skills
    skills = [
        UserSkill(user_id=user.id, skill_name="Python", proficiency_level="advanced", years_experience=5.0),
        UserSkill(user_id=user.id, skill_name="JavaScript", proficiency_level="intermediate", years_experience=3.0),
        UserSkill(user_id=user.id, skill_name="React", proficiency_level="intermediate", years_experience=2.0),
        UserSkill(user_id=user.id, skill_name="PostgreSQL", proficiency_level="beginner", years_experience=1.0)
    ]
    session.add_all(skills)
    
    # Sample repository
    repo = Repository(
        github_id=67890,
        name="awesome-project",
        full_name="sample_dev/awesome-project",
        description="A sample open source project for demonstration",
        language="Python",
        topics=["python", "machine-learning", "api"],
        stars=150,
        forks=25,
        open_issues=12,
        owner_id=user.id
    )
    session.add(repo)
    session.flush()
    
    # Sample issues
    issues = [
        Issue(
            github_id=11111,
            repository_id=repo.id,
            number=1,
            title="Add user authentication system",
            body="We need to implement a secure user authentication system using JWT tokens.",
            state="open",
            labels=["enhancement", "good first issue", "help wanted"],
            difficulty="medium",
            good_first_issue=True,
            help_wanted=True
        ),
        Issue(
            github_id=11112,
            repository_id=repo.id,
            number=2,
            title="Fix login form validation",
            body="The login form is not properly validating user input. Need to add proper validation.",
            state="open",
            labels=["bug", "good first issue"],
            difficulty="easy",
            good_first_issue=True,
            help_wanted=False
        ),
        Issue(
            github_id=11113,
            repository_id=repo.id,
            number=3,
            title="Implement advanced search functionality",
            body="Add advanced search with filters, sorting, and pagination for better user experience.",
            state="open",
            labels=["enhancement", "help wanted"],
            difficulty="hard",
            good_first_issue=False,
            help_wanted=True
        )
    ]
    session.add_all(issues)
    session.flush()
    
    # Sample embeddings (dummy vectors for demonstration)
    import numpy as np
    
    for issue in issues:
        # Generate random 384-dimensional vector (Sentence-BERT output size)
        embedding_vector = np.random.rand(384).tolist()
        
        issue_embedding = IssueEmbedding(
            issue_id=issue.id,
            embedding_vector=embedding_vector,
            embedding_model="all-MiniLM-L6-v2"
        )
        session.add(issue_embedding)
    
    # Commit all changes
    session.commit()

if __name__ == "__main__":
    print("🚀 Initializing OpenMatch Database...")
    init_database()
