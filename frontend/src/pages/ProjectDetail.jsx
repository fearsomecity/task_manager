import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { 
  Users, 
  Plus, 
  Trash2, 
  Settings, 
  UserPlus, 
  Calendar, 
  Clock, 
  AlertTriangle,
  Loader2,
  ChevronRight,
  ArrowRight,
  Info,
  CheckCircle,
  FileSpreadsheet,
  X,
  Edit2
} from 'lucide-react';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  
  // Data State
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [userRole, setUserRole] = useState('member'); // Role of current user in this project
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);

  // New Task Form State
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskError, setTaskError] = useState('');
  const [taskSubmitting, setTaskSubmitting] = useState(false);

  // Edit Task Form State
  const [editingTask, setEditingTask] = useState(null);

  // New Member Form State
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [memberError, setMemberError] = useState('');
  const [memberSubmitting, setMemberSubmitting] = useState(false);

  // Project Edit State
  const [editProjName, setEditProjName] = useState('');
  const [editProjDesc, setEditProjDesc] = useState('');
  const [editProjError, setEditProjError] = useState('');
  const [editProjSubmitting, setEditProjSubmitting] = useState(false);

  const fetchProjectData = async () => {
    try {
      setLoading(true);
      const projectRes = await api.get(`/projects/${id}`);
      const tasksRes = await api.get(`/projects/${id}/tasks`);

      if (projectRes.data.success) {
        setProject(projectRes.data.project);
        setUserRole(projectRes.data.role);
        setEditProjName(projectRes.data.project.name);
        setEditProjDesc(projectRes.data.project.description || '');
      }
      if (tasksRes.data.success) {
        setTasks(tasksRes.data.tasks);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load project details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  const isAdmin = userRole === 'admin';

  // Task Handlers
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle) {
      setTaskError('Task title is required');
      return;
    }

    setTaskError('');
    setTaskSubmitting(true);

    try {
      const response = await api.post(`/projects/${id}/tasks`, {
        title: taskTitle,
        description: taskDesc,
        assignee: taskAssignee || null,
        priority: taskPriority,
        dueDate: taskDueDate || null
      });

      if (response.data.success) {
        setTasks([response.data.task, ...tasks]);
        setIsTaskModalOpen(false);
        resetTaskForm();
      }
    } catch (err) {
      console.error(err);
      setTaskError(err.response?.data?.message || 'Failed to create task.');
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      const response = await api.put(`/tasks/${taskId}`, { status: newStatus });
      if (response.data.success) {
        setTasks(tasks.map(t => t._id === taskId ? response.data.task : t));
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleEditTaskSubmit = async (e) => {
    e.preventDefault();
    if (!editingTask.title) return;

    try {
      const response = await api.put(`/tasks/${editingTask._id}`, {
        title: editingTask.title,
        description: editingTask.description,
        assignee: editingTask.assignee || null,
        priority: editingTask.priority,
        dueDate: editingTask.dueDate || null,
        status: editingTask.status
      });

      if (response.data.success) {
        setTasks(tasks.map(t => t._id === editingTask._id ? response.data.task : t));
        setEditingTask(null);
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to edit task.');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task permanently?')) return;

    try {
      const response = await api.delete(`/tasks/${taskId}`);
      if (response.data.success) {
        setTasks(tasks.filter(t => t._id !== taskId));
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  // Member Handlers
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberEmail) {
      setMemberError('Email is required');
      return;
    }

    setMemberError('');
    setMemberSubmitting(true);

    try {
      const response = await api.post(`/projects/${id}/members`, {
        email: memberEmail,
        role: memberRole
      });

      if (response.data.success) {
        setProject(response.data.project);
        setIsMemberModalOpen(false);
        setMemberEmail('');
        setMemberRole('member');
      }
    } catch (err) {
      console.error(err);
      setMemberError(err.response?.data?.message || 'Failed to add member.');
    } finally {
      setMemberSubmitting(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member from project?')) return;

    try {
      const response = await api.delete(`/projects/${id}/members/${userId}`);
      if (response.data.success) {
        setProject(response.data.project);
        // Also refresh tasks, since assignments for removed user would clear
        const tasksRes = await api.get(`/projects/${id}/tasks`);
        setTasks(tasksRes.data.tasks);
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to remove member.');
    }
  };

  // Project Settings Handlers
  const handleUpdateProject = async (e) => {
    e.preventDefault();
    setEditProjError('');
    setEditProjSubmitting(true);

    try {
      const response = await api.put(`/projects/${id}`, {
        name: editProjName,
        description: editProjDesc
      });

      if (response.data.success) {
        setProject(response.data.project);
        setIsEditProjectModalOpen(false);
      }
    } catch (err) {
      console.error(err);
      setEditProjError(err.response?.data?.message || 'Failed to update project.');
    } finally {
      setEditProjSubmitting(false);
    }
  };

  const resetTaskForm = () => {
    setTaskTitle('');
    setTaskDesc('');
    setTaskAssignee('');
    setTaskPriority('medium');
    setTaskDueDate('');
    setTaskError('');
  };

  if (loading) {
    return (
      <div className="loading-container flex-center">
        <Loader2 size={40} className="animate-spin text-accent" />
        <p>Loading project dashboard...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="error-state-container flex-center">
        <AlertTriangle size={48} className="text-rose" />
        <h3>Error Loading Project</h3>
        <p>{error || 'Project not found'}</p>
        <button onClick={() => navigate('/projects')} className="btn btn-secondary mt-4">
          Back to Projects
        </button>
      </div>
    );
  }

  // Filter tasks into columns
  const todoTasks = tasks.filter(t => t.status === 'todo');
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
  const doneTasks = tasks.filter(t => t.status === 'done');

  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="project-detail-container animate-fade-in">
      {/* Project Banner Header */}
      <div className="project-detail-banner glass-panel">
        <div className="project-banner-main flex-between">
          <div>
            <div className="project-badge-row flex-center gap-2">
              <span className="badge badge-todo">Project Dashboard</span>
              <span className={`badge badge-${userRole}`}>{userRole}</span>
            </div>
            <h1 className="project-detail-title">{project.name}</h1>
            <p className="project-detail-desc">{project.description || 'No description provided.'}</p>
          </div>

          <div className="project-actions flex-center gap-3">
            {isAdmin && (
              <button 
                onClick={() => setIsEditProjectModalOpen(true)}
                className="btn btn-secondary flex-center gap-2"
                title="Edit Project Details"
              >
                <Settings size={16} />
                <span>Settings</span>
              </button>
            )}
            
            <button 
              onClick={() => setIsMemberModalOpen(true)}
              className="btn btn-secondary flex-center gap-2"
            >
              <Users size={16} />
              <span>Team ({project.members?.length || 1})</span>
            </button>

            {isAdmin && (
              <button 
                onClick={() => setIsTaskModalOpen(true)}
                className="btn btn-primary flex-center gap-2"
              >
                <Plus size={16} />
                <span>Create Task</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Board Layout */}
      <div className="board-container">
        {/* Column: To Do */}
        <div className="board-column">
          <div className="column-header flex-between">
            <div className="column-title flex-center gap-2">
              <span className="dot todo"></span>
              <h3>To Do</h3>
              <span className="column-count">{todoTasks.length}</span>
            </div>
          </div>
          <div className="column-tasks-list">
            {todoTasks.map(task => (
              <TaskCard 
                key={task._id} 
                task={task} 
                isAdmin={isAdmin}
                project={project}
                onStatusChange={handleUpdateTaskStatus}
                onDelete={handleDeleteTask}
                onEditClick={setEditingTask}
              />
            ))}
            {todoTasks.length === 0 && (
              <div className="empty-column-state flex-center">No tasks in backlog</div>
            )}
          </div>
        </div>

        {/* Column: In Progress */}
        <div className="board-column">
          <div className="column-header flex-between">
            <div className="column-title flex-center gap-2">
              <span className="dot in-progress"></span>
              <h3>In Progress</h3>
              <span className="column-count">{inProgressTasks.length}</span>
            </div>
          </div>
          <div className="column-tasks-list">
            {inProgressTasks.map(task => (
              <TaskCard 
                key={task._id} 
                task={task} 
                isAdmin={isAdmin}
                project={project}
                onStatusChange={handleUpdateTaskStatus}
                onDelete={handleDeleteTask}
                onEditClick={setEditingTask}
              />
            ))}
            {inProgressTasks.length === 0 && (
              <div className="empty-column-state flex-center">No active tasks</div>
            )}
          </div>
        </div>

        {/* Column: Done */}
        <div className="board-column">
          <div className="column-header flex-between">
            <div className="column-title flex-center gap-2">
              <span className="dot done"></span>
              <h3>Completed</h3>
              <span className="column-count">{doneTasks.length}</span>
            </div>
          </div>
          <div className="column-tasks-list">
            {doneTasks.map(task => (
              <TaskCard 
                key={task._id} 
                task={task} 
                isAdmin={isAdmin}
                project={project}
                onStatusChange={handleUpdateTaskStatus}
                onDelete={handleDeleteTask}
                onEditClick={setEditingTask}
              />
            ))}
            {doneTasks.length === 0 && (
              <div className="empty-column-state flex-center">No completed tasks</div>
            )}
          </div>
        </div>
      </div>

      {/* Task Creation Modal */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          resetTaskForm();
        }}
        title="Create New Task"
      >
        <form onSubmit={handleCreateTask}>
          {taskError && (
            <div className="auth-error flex-center mb-4">
              <AlertTriangle size={18} />
              <span>{taskError}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="taskTitle">Task Title</label>
            <input
              id="taskTitle"
              type="text"
              className="form-input"
              placeholder="e.g. Implement Oauth"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="taskDesc">Description</label>
            <textarea
              id="taskDesc"
              className="form-input"
              placeholder="Detailed task steps, expectations, and notes..."
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              rows={3}
            />
          </div>

          <div className="form-row flex gap-4">
            <div className="form-group flex-1">
              <label className="form-label" htmlFor="taskPrio">Priority</label>
              <select
                id="taskPrio"
                className="form-input"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group flex-1">
              <label className="form-label" htmlFor="taskDue">Due Date</label>
              <input
                id="taskDue"
                type="date"
                className="form-input"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="taskAssign">Assignee</label>
            <select
              id="taskAssign"
              className="form-input"
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
            >
              <option value="">Unassigned</option>
              {project.members?.map(m => (
                <option key={m.user?._id} value={m.user?._id}>
                  {m.user?.name} ({m.role})
                </option>
              ))}
            </select>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setIsTaskModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={taskSubmitting}>
              {taskSubmitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Team / Member Management Modal */}
      <Modal
        isOpen={isMemberModalOpen}
        onClose={() => {
          setIsMemberModalOpen(false);
          setMemberEmail('');
          setMemberError('');
        }}
        title="Project Team"
      >
        <div className="team-modal-content">
          {/* Members List */}
          <div className="members-list-container mb-6">
            <h4 className="section-small-title mb-3">Current Members</h4>
            <div className="members-scrollable-list">
              {project.members?.map(m => {
                const isProjectOwner = project.owner?._id === m.user?._id || project.owner === m.user?._id;
                return (
                  <div key={m.user?._id} className="member-item flex-between py-2 border-b">
                    <div className="member-info flex-center gap-2">
                      <div className="member-avatar flex-center">
                        {m.user?.name ? m.user.name.charAt(0) : 'U'}
                      </div>
                      <div>
                        <p className="member-name">{m.user?.name}</p>
                        <p className="member-email text-muted">{m.user?.email}</p>
                      </div>
                    </div>
                    <div className="member-action-row flex-center gap-2">
                      <span className={`badge badge-${m.role} badge-sm`}>
                        {isProjectOwner ? 'Owner' : m.role}
                      </span>
                      {isAdmin && !isProjectOwner && m.user?._id !== currentUser?.id && (
                        <button 
                          onClick={() => handleRemoveMember(m.user?._id)} 
                          className="member-remove-btn"
                          title="Remove Member"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Member Form (Admin Only) */}
          {isAdmin ? (
            <form onSubmit={handleAddMember} className="border-t pt-4">
              <h4 className="section-small-title mb-3">Invite Team Member</h4>
              
              {memberError && (
                <div className="auth-error flex-center mb-3">
                  <AlertTriangle size={16} />
                  <span>{memberError}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="memEmail">User Email</label>
                <input
                  id="memEmail"
                  type="email"
                  className="form-input"
                  placeholder="collaborator@example.com"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="memRole">Project Role</label>
                <select
                  id="memRole"
                  className="form-input"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                >
                  <option value="member">Member (Can update task status)</option>
                  <option value="admin">Admin (Full project CRUD privileges)</option>
                </select>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary w-full mt-2" 
                disabled={memberSubmitting}
              >
                {memberSubmitting ? 'Adding...' : 'Add Team Member'}
              </button>
            </form>
          ) : (
            <div className="member-info-tip flex gap-2 p-3 bg-tertiary rounded-md">
              <Info size={16} className="text-cyan mt-0.5" />
              <p className="text-muted text-xs">Only Project Admins can invite or remove team members.</p>
            </div>
          )}
        </div>
      </Modal>

      {/* Edit Project Modal */}
      <Modal
        isOpen={isEditProjectModalOpen}
        onClose={() => {
          setIsEditProjectModalOpen(false);
          setEditProjError('');
        }}
        title="Edit Project Details"
      >
        <form onSubmit={handleUpdateProject}>
          {editProjError && (
            <div className="auth-error flex-center mb-4">
              <AlertTriangle size={18} />
              <span>{editProjError}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="editPName">Project Name</label>
            <input
              id="editPName"
              type="text"
              className="form-input"
              value={editProjName}
              onChange={(e) => setEditProjName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="editPDesc">Description</label>
            <textarea
              id="editPDesc"
              className="form-input"
              value={editProjDesc}
              onChange={(e) => setEditProjDesc(e.target.value)}
              rows={4}
              maxLength={500}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditProjectModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={editProjSubmitting}>
              {editProjSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Task Modal */}
      {editingTask && (
        <Modal
          isOpen={!!editingTask}
          onClose={() => setEditingTask(null)}
          title="Edit Task Details"
        >
          <form onSubmit={handleEditTaskSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="editTTitle">Title</label>
              <input
                id="editTTitle"
                type="text"
                className="form-input"
                value={editingTask.title}
                onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="editTDesc">Description</label>
              <textarea
                id="editTDesc"
                className="form-input"
                value={editingTask.description || ''}
                onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="form-row flex gap-4">
              <div className="form-group flex-1">
                <label className="form-label" htmlFor="editTPrio">Priority</label>
                <select
                  id="editTPrio"
                  className="form-input"
                  value={editingTask.priority}
                  onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="form-group flex-1">
                <label className="form-label" htmlFor="editTDue">Due Date</label>
                <input
                  id="editTDue"
                  type="date"
                  className="form-input"
                  value={editingTask.dueDate ? new Date(editingTask.dueDate).toISOString().split('T')[0] : ''}
                  onChange={(e) => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row flex gap-4">
              <div className="form-group flex-1">
                <label className="form-label" htmlFor="editTAssign">Assignee</label>
                <select
                  id="editTAssign"
                  className="form-input"
                  value={editingTask.assignee?._id || editingTask.assignee || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, assignee: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {project.members?.map(m => (
                    <option key={m.user?._id} value={m.user?._id}>
                      {m.user?.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group flex-1">
                <label className="form-label" htmlFor="editTStatus">Status</label>
                <select
                  id="editTStatus"
                  className="form-input"
                  value={editingTask.status}
                  onChange={(e) => setEditingTask({ ...editingTask, status: e.target.value })}
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setEditingTask(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

// Internal Sub-component for Task Cards
const TaskCard = ({ task, isAdmin, project, onStatusChange, onDelete, onEditClick }) => {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'high': return 'badge-high';
      case 'medium': return 'badge-medium';
      case 'low': return 'badge-low';
      default: return '';
    }
  };

  const getNextStatus = (currentStatus) => {
    if (currentStatus === 'todo') return 'in_progress';
    if (currentStatus === 'in_progress') return 'done';
    return null;
  };

  const getPrevStatus = (currentStatus) => {
    if (currentStatus === 'in_progress') return 'todo';
    if (currentStatus === 'done') return 'in_progress';
    return null;
  };

  const nextStatus = getNextStatus(task.status);
  const prevStatus = getPrevStatus(task.status);

  return (
    <div className={`glass-card task-card ${isOverdue ? 'border-overdue' : ''}`}>
      <div className="task-card-header flex-between mb-2">
        <span className={`badge ${getPriorityClass(task.priority)}`}>
          {task.priority}
        </span>
        
        {isAdmin && (
          <div className="task-card-actions flex-center gap-1">
            <button 
              onClick={() => onEditClick(task)}
              className="task-action-icon-btn" 
              title="Edit Task"
            >
              <Edit2 size={12} />
            </button>
            <button 
              onClick={() => onDelete(task._id)}
              className="task-action-icon-btn text-rose-hover" 
              title="Delete Task"
            >
              <Trash2 size={12} />
            </button>
          </div>
        )}
      </div>

      <h4 className="task-card-title">{task.title}</h4>
      <p className="task-card-desc">{task.description}</p>

      {task.dueDate && (
        <div className={`task-card-due flex-center mb-3 ${isOverdue ? 'text-rose font-semibold' : 'text-muted'}`}>
          {isOverdue ? <AlertTriangle size={12} className="mr-1" /> : <Clock size={12} className="mr-1" />}
          <span>Due: {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
        </div>
      )}

      <div className="task-card-footer flex-between mt-4">
        {/* Assignee display */}
        <div className="task-assignee flex-center">
          <div className="assignee-avatar flex-center" title={task.assignee ? `Assigned to: ${task.assignee.name}` : 'Unassigned'}>
            {task.assignee?.name ? task.assignee.name.charAt(0) : '?'}
          </div>
          <span className="assignee-name text-xs text-muted">
            {task.assignee ? task.assignee.name : 'Unassigned'}
          </span>
        </div>

        {/* Status transition triggers */}
        <div className="task-status-triggers flex-center gap-1">
          {prevStatus && (
            <button 
              onClick={() => onStatusChange(task._id, prevStatus)}
              className="btn btn-secondary btn-sm p-1"
              title={`Move back to ${prevStatus.replace('_', ' ')}`}
            >
              ←
            </button>
          )}
          {nextStatus && (
            <button 
              onClick={() => onStatusChange(task._id, nextStatus)}
              className="btn btn-secondary btn-sm p-1"
              title={`Move to ${nextStatus.replace('_', ' ')}`}
            >
              →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
