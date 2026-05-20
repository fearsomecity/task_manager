import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { 
  FolderGit2, 
  Plus, 
  Users, 
  Trash2, 
  Calendar, 
  FolderLock, 
  Loader2, 
  AlertCircle,
  FolderOpen
} from 'lucide-react';

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [modalError, setModalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const response = await api.get('/projects');
      if (response.data.success) {
        setProjects(response.data.projects);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch projects. Please reload.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectName) {
      setModalError('Project name is required');
      return;
    }

    setModalError('');
    setIsSubmitting(true);

    try {
      const response = await api.post('/projects', {
        name: projectName,
        description: projectDesc,
      });

      if (response.data.success) {
        // Add new project to local state and close modal
        setProjects([response.data.project, ...projects]);
        setIsModalOpen(false);
        setProjectName('');
        setProjectDesc('');
      }
    } catch (err) {
      console.error(err);
      setModalError(err.response?.data?.message || 'Failed to create project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (projectId, e) => {
    e.preventDefault(); // Stop redirection to project detail page
    if (!window.confirm('Are you sure you want to delete this project? This will permanently remove all associated tasks.')) {
      return;
    }

    try {
      const response = await api.delete(`/projects/${projectId}`);
      if (response.data.success) {
        setProjects(projects.filter(p => p._id !== projectId));
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to delete project.');
    }
  };

  if (loading) {
    return (
      <div className="loading-container flex-center">
        <Loader2 size={40} className="animate-spin text-accent" />
        <p>Loading projects...</p>
      </div>
    );
  }

  return (
    <div className="projects-container animate-fade-in">
      <div className="projects-header flex-between">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Collaborate and manage workflows with your team</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)} 
          className="btn btn-primary flex-center gap-2"
        >
          <Plus size={18} />
          Create Project
        </button>
      </div>

      {error && (
        <div className="error-banner flex-center">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {projects.length > 0 ? (
        <div className="projects-grid">
          {projects.map((project) => {
            const isOwner = project.owner?._id === user?.id || project.owner === user?.id;
            return (
              <Link 
                to={`/projects/${project._id}`} 
                key={project._id} 
                className="glass-card project-card"
              >
                <div className="project-card-header flex-between">
                  <div className="project-title-area">
                    <FolderOpen className="project-card-icon" size={20} />
                    <h3 className="project-card-title">{project.name}</h3>
                  </div>
                  {isOwner && (
                    <button 
                      onClick={(e) => handleDeleteProject(project._id, e)} 
                      className="project-delete-btn"
                      title="Delete Project"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                <p className="project-card-desc">
                  {project.description || 'No description provided.'}
                </p>

                <div className="project-card-footer flex-between">
                  <div className="project-meta flex-center">
                    <Users size={16} />
                    <span>{project.members?.length || 1} members</span>
                  </div>
                  
                  <div className="project-owner flex-center">
                    <div className="owner-avatar flex-center" title={`Owner: ${project.owner?.name}`}>
                      {project.owner?.name ? project.owner.name.charAt(0) : 'O'}
                    </div>
                    <span>{isOwner ? 'You' : project.owner?.name}</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty-projects-state glass-panel flex-center">
          <FolderLock size={64} className="text-muted" />
          <h3>No Projects Found</h3>
          <p>Create a project or get invited to one to start managing your tasks.</p>
          <button 
            onClick={() => setIsModalOpen(true)} 
            className="btn btn-primary flex-center gap-2 mt-4"
          >
            <Plus size={18} />
            Create Your First Project
          </button>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setProjectName('');
          setProjectDesc('');
          setModalError('');
        }}
        title="Create New Project"
      >
        <form onSubmit={handleCreateProject}>
          {modalError && (
            <div className="auth-error flex-center mb-4">
              <AlertCircle size={18} />
              <span>{modalError}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="projName">Project Name</label>
            <input
              id="projName"
              type="text"
              className="form-input"
              placeholder="e.g. Website Redesign"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="projDesc">Description</label>
            <textarea
              id="projDesc"
              className="form-input"
              placeholder="Provide a brief summary of the goals and deliverables..."
              value={projectDesc}
              onChange={(e) => setProjectDesc(e.target.value)}
              rows={4}
              maxLength={500}
            />
          </div>

          <div className="modal-footer">
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Projects;
