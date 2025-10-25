import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';

// Use relative path for API calls when deployed, absolute for development
const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:5000/api' 
  : '/api';

// ... rest of the App.jsx code remains the same until the axios calls

const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Expert'];
const EXPERIENCE_LEVELS = ['Junior', 'Mid', 'Senior'];
const PROJECT_STATUS = ['Planning', 'Active', 'Completed'];

function App() {
  const [activeTab, setActiveTab] = useState('personnel');
  const [personnel, setPersonnel] = useState([]);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [showPersonnelForm, setShowPersonnelForm] = useState(false);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [editingPersonnel, setEditingPersonnel] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [matches, setMatches] = useState([]);
  const [userGrowth, setUserGrowth] = useState([]);
  const [utilization, setUtilization] = useState([]);
  const [searchFilters, setSearchFilters] = useState({
    experience_level: '',
    skill: '',
    min_proficiency: ''
  });

  useEffect(() => {
    fetchPersonnel();
    fetchProjects();
    fetchSkills();
    fetchReports();
  }, []);

  const fetchPersonnel = async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      const url = filters.experience_level || filters.skill 
        ? `${API_BASE}/personnel/search?${params}`
        : `${API_BASE}/personnel`;
      
      const response = await axios.get(url);
      setPersonnel(response.data);
    } catch (error) {
      console.error('Error fetching personnel:', error);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API_BASE}/projects`);
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const fetchSkills = async () => {
    try {
      const response = await axios.get(`${API_BASE}/skills`);
      setSkills(response.data);
    } catch (error) {
      console.error('Error fetching skills:', error);
    }
  };

  const fetchReports = async () => {
    try {
      const [growthRes, utilizationRes] = await Promise.all([
        axios.get(`${API_BASE}/reports/user-growth`),
        axios.get(`${API_BASE}/reports/utilization`)
      ]);
      setUserGrowth(growthRes.data);
      setUtilization(utilizationRes.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const handleSearch = () => {
    fetchPersonnel(searchFilters);
  };

  const handleClearSearch = () => {
    setSearchFilters({ experience_level: '', skill: '', min_proficiency: '' });
    fetchPersonnel();
  };

  const savePersonnel = async (personnelData) => {
    try {
      if (editingPersonnel) {
        await axios.put(`${API_BASE}/personnel/${editingPersonnel.id}`, personnelData);
      } else {
        await axios.post(`${API_BASE}/personnel`, personnelData);
      }
      setShowPersonnelForm(false);
      setEditingPersonnel(null);
      fetchPersonnel();
    } catch (error) {
      console.error('Error saving personnel:', error);
    }
  };

  const saveProject = async (projectData) => {
    try {
      if (editingProject) {
        await axios.put(`${API_BASE}/projects/${editingProject.id}`, projectData);
      } else {
        await axios.post(`${API_BASE}/projects`, projectData);
      }
      setShowProjectForm(false);
      setEditingProject(null);
      fetchProjects();
    } catch (error) {
      console.error('Error saving project:', error);
    }
  };

  const deletePersonnel = async (id) => {
    if (window.confirm('Are you sure you want to delete this personnel?')) {
      try {
        await axios.delete(`${API_BASE}/personnel/${id}`);
        fetchPersonnel();
      } catch (error) {
        console.error('Error deleting personnel:', error);
      }
    }
  };

  const getMatches = async (projectId) => {
    try {
      const response = await axios.get(`${API_BASE}/projects/${projectId}/matches`);
      setMatches(response.data.matches);
      setSelectedProject(response.data.project);
    } catch (error) {
      console.error('Error fetching matches:', error);
    }
  };

  const allocatePersonnel = async (projectId, personnelId) => {
    try {
      const startDate = prompt('Enter start date (YYYY-MM-DD):');
      const endDate = prompt('Enter end date (YYYY-MM-DD):');
      
      if (startDate && endDate) {
        await axios.post(`${API_BASE}/projects/${projectId}/allocate`, {
          personnel_id: personnelId,
          start_date: startDate,
          end_date: endDate
        });
        alert('Personnel allocated successfully!');
        fetchProjects();
      }
    } catch (error) {
      console.error('Error allocating personnel:', error);
    }
  };

  const getMatchScoreClass = (score) => {
    if (score >= 80) return 'match-high';
    if (score >= 60) return 'match-medium';
    return 'match-low';
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Personnel Management System</h1>
        <p>Manage your team and projects efficiently</p>
      </div>

      <div className="nav-tabs">
        <button 
          className={`nav-tab ${activeTab === 'personnel' ? 'active' : ''}`}
          onClick={() => setActiveTab('personnel')}
        >
          Personnel
        </button>
        <button 
          className={`nav-tab ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveTab('projects')}
        >
          Projects
        </button>
        <button 
          className={`nav-tab ${activeTab === 'matching' ? 'active' : ''}`}
          onClick={() => setActiveTab('matching')}
        >
          Smart Matching
        </button>
        <button 
          className={`nav-tab ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          Reports & Analytics
        </button>
      </div>

      {activeTab === 'personnel' && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>Personnel Management</h2>
              <button 
                className="btn btn-primary"
                onClick={() => {
                  setEditingPersonnel(null);
                  setShowPersonnelForm(true);
                }}
              >
                Add New Personnel
              </button>
            </div>

            {/* Search Filters */}
            <div className="card" style={{ marginBottom: '20px' }}>
              <h3>Search & Filter</h3>
              <div className="grid grid-3">
                <div className="form-group">
                  <label className="form-label">Experience Level</label>
                  <select 
                    className="form-control"
                    value={searchFilters.experience_level}
                    onChange={(e) => setSearchFilters({...searchFilters, experience_level: e.target.value})}
                  >
                    <option value="">All Levels</option>
                    {EXPERIENCE_LEVELS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skill</label>
                  <select 
                    className="form-control"
                    value={searchFilters.skill}
                    onChange={(e) => setSearchFilters({...searchFilters, skill: e.target.value})}
                  >
                    <option value="">All Skills</option>
                    {skills.map(skill => (
                      <option key={skill.id} value={skill.name}>{skill.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Min Proficiency</label>
                  <select 
                    className="form-control"
                    value={searchFilters.min_proficiency}
                    onChange={(e) => setSearchFilters({...searchFilters, min_proficiency: e.target.value})}
                  >
                    <option value="">Any Proficiency</option>
                    {PROFICIENCY_LEVELS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-primary" onClick={handleSearch}>Search</button>
                <button className="btn" onClick={handleClearSearch}>Clear</button>
              </div>
            </div>

            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Experience</th>
                  <th>Skills</th>
                  <th>Date Added</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {personnel.map(person => (
                  <tr key={person.id}>
                    <td>{person.name}</td>
                    <td>{person.role_title}</td>
                    <td>{person.experience_level}</td>
                    <td>
                      {person.skills.map(skill => (
                        <span key={skill.name} className="skill-tag">
                          {skill.name} ({skill.proficiency_level})
                        </span>
                      ))}
                    </td>
                    <td>{new Date(person.created_at).toLocaleDateString()}</td>
                    <td>
                      <button 
                        className="btn"
                        onClick={() => {
                          setEditingPersonnel(person);
                          setShowPersonnelForm(true);
                        }}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn btn-danger"
                        onClick={() => deletePersonnel(person.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showPersonnelForm && (
            <PersonnelForm
              personnel={editingPersonnel}
              skills={skills}
              onSave={savePersonnel}
              onCancel={() => {
                setShowPersonnelForm(false);
                setEditingPersonnel(null);
              }}
            />
          )}
        </div>
      )}

      {activeTab === 'projects' && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>Project Management</h2>
              <button 
                className="btn btn-primary"
                onClick={() => {
                  setEditingProject(null);
                  setShowProjectForm(true);
                }}
              >
                Create New Project
              </button>
            </div>

            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Team Size</th>
                  <th>Required Skills</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(project => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>{project.description}</td>
                    <td>{project.status}</td>
                    <td>{project.current_team_size} / {project.team_capacity}</td>
                    <td>
                      {project.required_skills.map(skill => (
                        <span key={skill.name} className="skill-tag">
                          {skill.name} ({skill.required_proficiency})
                        </span>
                      ))}
                    </td>
                    <td>
                      <button 
                        className="btn"
                        onClick={() => {
                          setEditingProject(project);
                          setShowProjectForm(true);
                        }}
                      >
                        Edit
                      </button>
                      <button 
                        className="btn btn-primary"
                        onClick={() => getMatches(project.id)}
                      >
                        Find Matches
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showProjectForm && (
            <ProjectForm
              project={editingProject}
              skills={skills}
              onSave={saveProject}
              onCancel={() => {
                setShowProjectForm(false);
                setEditingProject(null);
              }}
            />
          )}
        </div>
      )}

      {activeTab === 'matching' && (
        <div>
          <div className="card">
            <h2>Smart Matching</h2>
            {selectedProject && (
              <div style={{ marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '4px' }}>
                <h3>Project: {selectedProject.name}</h3>
                <p><strong>Required Skills:</strong> {selectedProject.required_skills.map(skill => 
                  `${skill.name} (${skill.required_proficiency})`
                ).join(', ')}</p>
              </div>
            )}
            
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Experience</th>
                  <th>Match Score</th>
                  <th>Skills Match</th>
                  <th>Availability</th>
                  <th>Skills</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {matches.map(match => (
                  <tr key={match.personnel_id}>
                    <td>{match.name}</td>
                    <td>{match.role_title}</td>
                    <td>{match.experience_level}</td>
                    <td>
                      <span className={`match-score ${getMatchScoreClass(match.match_score)}`}>
                        {match.match_score}%
                      </span>
                    </td>
                    <td>{match.skills_matched}/{match.total_required_skills} ({match.skills_match_percentage}%)</td>
                    <td>{match.availability_score}%</td>
                    <td>
                      {match.skills.map(skill => (
                        <span key={skill.name} className="skill-tag">
                          {skill.name} ({skill.proficiency_level})
                        </span>
                      ))}
                    </td>
                    <td>
                      {selectedProject && (
                        <button 
                          className="btn btn-success"
                          onClick={() => allocatePersonnel(selectedProject.id, match.personnel_id)}
                        >
                          Allocate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="grid">
          <div className="chart-container">
            <h2>User Growth Over Time</h2>
            <LineChart width={500} height={300} data={userGrowth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="cumulative_total" stroke="#8884d8" name="Total Users" />
              <Line type="monotone" dataKey="count" stroke="#82ca9d" name="New Users" />
            </LineChart>
          </div>

          <div className="chart-container">
            <h2>Personnel Utilization (Next 3 Months)</h2>
            <BarChart width={500} height={300} data={utilization}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="allocated_days" fill="#8884d8" name="Allocated Days" />
            </BarChart>
          </div>

          <div className="chart-container">
            <h2>Experience Level Distribution</h2>
            <PieChart width={400} height={300}>
              <Pie
                data={Object.entries(
                  personnel.reduce((acc, person) => {
                    acc[person.experience_level] = (acc[person.experience_level] || 0) + 1;
                    return acc;
                  }, {})
                ).map(([name, value]) => ({ name, value }))}
                cx="50%"
                cy="50%"
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label
              >
                {['#0088FE', '#00C49F', '#FFBB28'].map((color, index) => (
                  <Cell key={`cell-${index}`} fill={color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </div>
        </div>
      )}
    </div>
  );
}

function PersonnelForm({ personnel, skills, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: personnel?.name || '',
    role_title: personnel?.role_title || '',
    experience_level: personnel?.experience_level || 'Mid',
    skills: personnel?.skills || []
  });

  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'Programming Languages',
    proficiency_level: 'Intermediate'
  });

  const addSkill = () => {
    if (newSkill.name && !formData.skills.find(s => s.name === newSkill.name)) {
      setFormData({
        ...formData,
        skills: [...formData.skills, { ...newSkill }]
      });
      setNewSkill({ name: '', category: 'Programming Languages', proficiency_level: 'Intermediate' });
    }
  };

  const removeSkill = (skillName) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(s => s.name !== skillName)
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="card">
      <h2>{personnel ? 'Edit Personnel' : 'Add New Personnel'}</h2>
      <form onSubmit={handleSubmit}>
        <div className="grid grid-2">
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              type="text"
              className="form-control"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Role/Title</label>
            <input
              type="text"
              className="form-control"
              value={formData.role_title}
              onChange={(e) => setFormData({...formData, role_title: e.target.value})}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Experience Level</label>
          <select
            className="form-control"
            value={formData.experience_level}
            onChange={(e) => setFormData({...formData, experience_level: e.target.value})}
          >
            {EXPERIENCE_LEVELS.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Skills</label>
          <div className="grid grid-3">
            <input
              type="text"
              className="form-control"
              placeholder="Skill name"
              value={newSkill.name}
              onChange={(e) => setNewSkill({...newSkill, name: e.target.value})}
            />
            <select
              className="form-control"
              value={newSkill.category}
              onChange={(e) => setNewSkill({...newSkill, category: e.target.value})}
            >
              <option value="Programming Languages">Programming Languages</option>
              <option value="Tools">Tools</option>
              <option value="Databases">Databases</option>
              <option value="Other">Other</option>
            </select>
            <select
              className="form-control"
              value={newSkill.proficiency_level}
              onChange={(e) => setNewSkill({...newSkill, proficiency_level: e.target.value})}
            >
              {PROFICIENCY_LEVELS.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          <button type="button" className="btn" onClick={addSkill} style={{ marginTop: '10px' }}>
            Add Skill
          </button>
        </div>

        <div>
          {formData.skills.map(skill => (
            <span key={skill.name} className="skill-tag">
              {skill.name} ({skill.proficiency_level})
              <button 
                type="button"
                onClick={() => removeSkill(skill.name)}
                style={{ marginLeft: '5px', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ×
              </button>
            </span>
          ))}
        </div>

        <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-primary">Save</button>
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

function ProjectForm({ project, skills, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    name: project?.name || '',
    description: project?.description || '',
    start_date: project?.start_date || '',
    end_date: project?.end_date || '',
    status: project?.status || 'Planning',
    team_capacity: project?.team_capacity || 1,
    required_skills: project?.required_skills || []
  });

  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'Programming Languages',
    required_proficiency: 'Intermediate'
  });

  const addSkill = () => {
    if (newSkill.name && !formData.required_skills.find(s => s.name === newSkill.name)) {
      setFormData({
        ...formData,
        required_skills: [...formData.required_skills, { ...newSkill }]
      });
      setNewSkill({ name: '', category: 'Programming Languages', required_proficiency: 'Intermediate' });
    }
  };

  const removeSkill = (skillName) => {
    setFormData({
      ...formData,
      required_skills: formData.required_skills.filter(s => s.name !== skillName)
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="card">
      <h2>{project ? 'Edit Project' : 'Create New Project'}</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Project Name</label>
          <input
            type="text"
            className="form-control"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea
            className="form-control"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            rows="3"
          />
        </div>

        <div className="grid grid-2">
          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-control"
              value={formData.start_date}
              onChange={(e) => setFormData({...formData, start_date: e.target.value})}
            />
          </div>
          <div className="form-group">
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-control"
              value={formData.end_date}
              onChange={(e) => setFormData({...formData, end_date: e.target.value})}
            />
          </div>
        </div>

        <div className="grid grid-2">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({...formData, status: e.target.value})}
            >
              {PROJECT_STATUS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Team Capacity</label>
            <input
              type="number"
              className="form-control"
              value={formData.team_capacity}
              onChange={(e) => setFormData({...formData, team_capacity: parseInt(e.target.value)})}
              min="1"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Required Skills</label>
          <div className="grid grid-3">
            <input
              type="text"
              className="form-control"
              placeholder="Skill name"
              value={newSkill.name}
              onChange={(e) => setNewSkill({...newSkill, name: e.target.value})}
            />
            <select
              className="form-control"
              value={newSkill.category}
              onChange={(e) => setNewSkill({...newSkill, category: e.target.value})}
            >
              <option value="Programming Languages">Programming Languages</option>
              <option value="Tools">Tools</option>
              <option value="Databases">Databases</option>
              <option value="Other">Other</option>
            </select>
            <select
              className="form-control"
              value={newSkill.required_proficiency}
              onChange={(e) => setNewSkill({...newSkill, required_proficiency: e.target.value})}
            >
              {PROFICIENCY_LEVELS.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          <button type="button" className="btn" onClick={addSkill} style={{ marginTop: '10px' }}>
            Add Required Skill
          </button>
        </div>

        <div>
          {formData.required_skills.map(skill => (
            <span key={skill.name} className="skill-tag">
              {skill.name} ({skill.required_proficiency})
              <button 
                type="button"
                onClick={() => removeSkill(skill.name)}
                style={{ marginLeft: '5px', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ×
              </button>
            </span>
          ))}
        </div>

        <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-primary">Save</button>
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export default App;