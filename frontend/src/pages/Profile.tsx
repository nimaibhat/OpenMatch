import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  UserIcon, 
  CodeBracketIcon, 
  MapPinIcon, 
  BuildingOfficeIcon,
  GlobeAltIcon,
  StarIcon,
  UserGroupIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

interface Skill {
  skill_name: string;
  proficiency_level: string;
  years_experience: number;
  confidence_score: number;
}

interface Repository {
  name: string;
  full_name: string;
  language: string;
  stars: number;
  forks: number;
  description: string;
}

interface UserProfile {
  id: number;
  username: string;
  email?: string;
  bio?: string;
  location?: string;
  company?: string;
  blog?: string;
  hireable: boolean;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  skills: Skill[];
  repositories: Repository[];
}

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingSkills, setEditingSkills] = useState(false);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [newSkill, setNewSkill] = useState({
    skill_name: '',
    proficiency_level: 'intermediate',
    years_experience: 1,
    confidence_score: 0.5
  });

  const proficiencyLevels = ['beginner', 'intermediate', 'advanced', 'expert'];

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    
    fetchProfile();
  }, [user, navigate]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/user/${user?.id}/profile`);
      
      if (response.data.success) {
        setProfile(response.data.profile);
        setSkills(response.data.profile.skills);
      }
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSkills = async () => {
    try {
      const response = await axios.put(`/api/user/${user?.id}/skills`, {
        skills: skills
      });
      
      if (response.data.success) {
        toast.success('Skills updated successfully');
        setEditingSkills(false);
        fetchProfile(); // Refresh profile data
      }
    } catch (error: any) {
      console.error('Error updating skills:', error);
      toast.error('Failed to update skills');
    }
  };

  const addSkill = () => {
    if (!newSkill.skill_name.trim()) {
      toast.error('Please enter a skill name');
      return;
    }
    
    if (skills.some(skill => skill.skill_name.toLowerCase() === newSkill.skill_name.toLowerCase())) {
      toast.error('Skill already exists');
      return;
    }
    
    setSkills([...skills, { ...newSkill, skill_name: newSkill.skill_name.trim() }]);
    setNewSkill({
      skill_name: '',
      proficiency_level: 'intermediate',
      years_experience: 1,
      confidence_score: 0.5
    });
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const updateSkill = (index: number, field: keyof Skill, value: any) => {
    const updatedSkills = [...skills];
    updatedSkills[index] = { ...updatedSkills[index], [field]: value };
    setSkills(updatedSkills);
  };

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Profile not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Profile
          </h1>
          <p className="text-gray-600">
            Manage your skills and profile information
          </p>
        </div>

        {/* Profile Information */}
        <div className="card mb-8">
          <div className="flex items-start space-x-6">
            <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center">
              <UserIcon className="w-10 h-10 text-primary-600" />
            </div>
            
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                {profile.username}
              </h2>
              
              {profile.bio && (
                <p className="text-gray-600 mb-4">{profile.bio}</p>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {profile.email && (
                  <div className="flex items-center text-gray-600">
                    <UserIcon className="w-4 h-4 mr-2" />
                    {profile.email}
                  </div>
                )}
                
                {profile.location && (
                  <div className="flex items-center text-gray-600">
                    <MapPinIcon className="w-4 h-4 mr-2" />
                    {profile.location}
                  </div>
                )}
                
                {profile.company && (
                  <div className="flex items-center text-gray-600">
                    <BuildingOfficeIcon className="w-4 h-4 mr-2" />
                    {profile.company}
                  </div>
                )}
                
                {profile.blog && (
                  <div className="flex items-center text-gray-600">
                    <GlobeAltIcon className="w-4 h-4 mr-2" />
                    <a href={profile.blog} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                      {profile.blog}
                    </a>
                  </div>
                )}
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-2xl font-bold text-primary-600">{profile.public_repos}</div>
              <div className="text-sm text-gray-500">Repositories</div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card text-center">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <CodeBracketIcon className="w-6 h-6 text-primary-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{profile.public_repos}</div>
            <div className="text-sm text-gray-600">Public Repositories</div>
          </div>
          
          <div className="card text-center">
            <div className="w-12 h-12 bg-success-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <UserGroupIcon className="w-6 h-6 text-success-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{profile.followers}</div>
            <div className="text-sm text-gray-600">Followers</div>
          </div>
          
          <div className="card text-center">
            <div className="w-12 h-12 bg-warning-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <UserGroupIcon className="w-6 h-6 text-warning-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{profile.following}</div>
            <div className="text-sm text-gray-600">Following</div>
          </div>
        </div>

        {/* Skills Section */}
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900">Skills & Expertise</h3>
            {!editingSkills ? (
              <button
                onClick={() => setEditingSkills(true)}
                className="btn-secondary text-sm"
              >
                <PencilIcon className="w-4 h-4 mr-2" />
                Edit Skills
              </button>
            ) : (
              <div className="flex space-x-2">
                <button
                  onClick={handleUpdateSkills}
                  className="btn-success text-sm"
                >
                  <CheckIcon className="w-4 h-4 mr-2" />
                  Save
                </button>
                <button
                  onClick={() => {
                    setEditingSkills(false);
                    setSkills(profile.skills); // Reset to original
                  }}
                  className="btn-secondary text-sm"
                >
                  <XMarkIcon className="w-4 h-4 mr-2" />
                  Cancel
                </button>
              </div>
            )}
          </div>

          {editingSkills && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3">Add New Skill</h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Skill name"
                  value={newSkill.skill_name}
                  onChange={(e) => setNewSkill({ ...newSkill, skill_name: e.target.value })}
                  className="input-field"
                />
                <select
                  value={newSkill.proficiency_level}
                  onChange={(e) => setNewSkill({ ...newSkill, proficiency_level: e.target.value })}
                  className="input-field"
                >
                  {proficiencyLevels.map(level => (
                    <option key={level} value={level} className="capitalize">
                      {level}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Years"
                  min="0"
                  step="0.5"
                  value={newSkill.years_experience}
                  onChange={(e) => setNewSkill({ ...newSkill, years_experience: parseFloat(e.target.value) || 0 })}
                  className="input-field"
                />
                <button
                  onClick={addSkill}
                  className="btn-primary text-sm"
                >
                  Add Skill
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {skills.map((skill, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{skill.skill_name}</h4>
                  {editingSkills && (
                    <button
                      onClick={() => removeSkill(index)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Proficiency:</span>
                    {editingSkills ? (
                      <select
                        value={skill.proficiency_level}
                        onChange={(e) => updateSkill(index, 'proficiency_level', e.target.value)}
                        className="text-sm border border-gray-300 rounded px-2 py-1"
                      >
                        {proficiencyLevels.map(level => (
                          <option key={level} value={level} className="capitalize">
                            {level}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="capitalize text-gray-900">{skill.proficiency_level}</span>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Experience:</span>
                    {editingSkills ? (
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={skill.years_experience}
                        onChange={(e) => updateSkill(index, 'years_experience', parseFloat(e.target.value) || 0)}
                        className="text-sm border border-gray-300 rounded px-2 py-1 w-20"
                      />
                    ) : (
                      <span className="text-gray-900">{skill.years_experience} years</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {skills.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No skills added yet. Add your first skill to get started!
            </div>
          )}
        </div>

        {/* Repositories Section */}
        <div className="card">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">Recent Repositories</h3>
          
          {profile.repositories.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No repositories found.
            </div>
          ) : (
            <div className="space-y-4">
              {profile.repositories.slice(0, 10).map((repo, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">{repo.name}</h4>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <span className="flex items-center">
                        <StarIcon className="w-4 h-4 mr-1" />
                        {repo.stars}
                      </span>
                      <span className="flex items-center">
                        <CodeBracketIcon className="w-4 h-4 mr-1" />
                        {repo.forks}
                      </span>
                    </div>
                  </div>
                  
                  {repo.description && (
                    <p className="text-gray-600 text-sm mb-2">{repo.description}</p>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">{repo.full_name}</span>
                    {repo.language && (
                      <span className="badge badge-secondary">{repo.language}</span>
                    )}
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

export default Profile;
