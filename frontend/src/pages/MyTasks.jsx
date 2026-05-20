import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Loader2, 
  ListTodo,
  ExternalLink,
  RefreshCw
} from 'lucide-react';

const MyTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMyTasks = async () => {
    try {
      setLoading(true);
      const response = await api.get('/tasks/my');
      if (response.data.success) {
        setTasks(response.data.tasks);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch your tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyTasks();
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const response = await api.put(`/tasks/${taskId}`, { status: newStatus });
      if (response.data.success) {
        // Update local tasks list with the updated status
        setTasks(tasks.map(t => t._id === taskId ? response.data.task : t));
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update task status.');
    }
  };

  if (loading) {
    return (
      <div className="loading-container flex-center">
        <Loader2 size={40} className="animate-spin text-accent" />
        <p>Retrieving your action items...</p>
      </div>
    );
  }

  const activeTasks = tasks.filter(t => t.status !== 'done');
  const completedTasks = tasks.filter(t => t.status === 'done');

  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high': return 'badge-high';
      case 'medium': return 'badge-medium';
      case 'low': return 'badge-low';
      default: return '';
    }
  };

  return (
    <div className="my-tasks-container animate-fade-in">
      <div className="my-tasks-header flex-between">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">Personal todo list gathered across all your project workspaces</p>
        </div>
        <button onClick={fetchMyTasks} className="btn btn-secondary flex-center gap-2">
          <RefreshCw size={16} />
          Sync Tasks
        </button>
      </div>

      {error && (
        <div className="error-banner flex-center mb-6">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {tasks.length > 0 ? (
        <div className="my-tasks-layout">
          {/* Active Tasks list */}
          <div className="my-tasks-section">
            <h3 className="section-title mb-4 flex-center gap-2">
              <Clock size={20} className="text-amber" />
              <span>Active Items ({activeTasks.length})</span>
            </h3>

            {activeTasks.length > 0 ? (
              <div className="task-row-list">
                {activeTasks.map(task => {
                  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
                  return (
                    <div 
                      key={task._id} 
                      className={`glass-card task-row flex-between ${isOverdue ? 'border-overdue' : ''}`}
                    >
                      <div className="task-row-left">
                        <div className="task-row-project-tag">
                          {task.project?.name || 'Project'}
                        </div>
                        <h4 className="task-row-title">{task.title}</h4>
                        <p className="task-row-desc">{task.description}</p>
                        <div className="task-row-meta flex-center gap-3">
                          <span className={`badge ${getPriorityBadge(task.priority)} badge-sm`}>
                            {task.priority}
                          </span>
                          <span className={`task-row-due flex-center text-xs ${isOverdue ? 'text-rose font-semibold' : 'text-muted'}`}>
                            <Clock size={12} className="mr-1" />
                            {isOverdue ? 'Overdue: ' : 'Due: '} {formatDate(task.dueDate)}
                          </span>
                        </div>
                      </div>

                      <div className="task-row-right flex-center gap-3">
                        <div className="task-row-status-select">
                          <label htmlFor={`status-${task._id}`} className="sr-only">Status</label>
                          <select
                            id={`status-${task._id}`}
                            className="form-input py-1 px-3 text-sm bg-tertiary"
                            value={task.status}
                            onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="done">Completed</option>
                          </select>
                        </div>
                        <Link 
                          to={`/projects/${task.project?._id || task.project}`} 
                          className="btn btn-secondary btn-sm p-2"
                          title="Open Project Workspace"
                        >
                          <ExternalLink size={14} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-section-state glass-panel flex-center">
                <CheckCircle2 size={48} className="text-emerald mb-2" />
                <p>Clean board! No pending tasks assigned to you.</p>
              </div>
            )}
          </div>

          {/* Completed Tasks list */}
          <div className="my-tasks-section mt-8">
            <h3 className="section-title mb-4 flex-center gap-2">
              <CheckCircle2 size={20} className="text-emerald" />
              <span>Completed Items ({completedTasks.length})</span>
            </h3>

            {completedTasks.length > 0 ? (
              <div className="task-row-list opacity-80">
                {completedTasks.map(task => (
                  <div key={task._id} className="glass-card task-row completed flex-between">
                    <div className="task-row-left">
                      <div className="task-row-project-tag">
                        {task.project?.name || 'Project'}
                      </div>
                      <h4 className="task-row-title text-line-through">{task.title}</h4>
                      <p className="task-row-desc">{task.description}</p>
                      <div className="task-row-meta flex-center gap-3">
                        <span className="badge badge-done badge-sm">Done</span>
                        <span className="text-muted text-xs">
                          Completed successfully
                        </span>
                      </div>
                    </div>

                    <div className="task-row-right flex-center gap-3">
                      <select
                        className="form-input py-1 px-3 text-sm bg-tertiary"
                        value={task.status}
                        onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      >
                        <option value="todo">Reopen (To Do)</option>
                        <option value="in_progress">Reopen (In Progress)</option>
                        <option value="done">Completed</option>
                      </select>
                      <Link 
                        to={`/projects/${task.project?._id || task.project}`} 
                        className="btn btn-secondary btn-sm p-2"
                        title="Open Project Workspace"
                      >
                        <ExternalLink size={14} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-section-state glass-panel flex-center">
                <ListTodo size={36} className="text-muted" />
                <p>Tasks you finish will be archived here.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="empty-tasks-state glass-panel flex-center">
          <ListTodo size={64} className="text-muted" />
          <h3>No Assigned Tasks</h3>
          <p>You haven't been assigned any tasks yet. Head over to projects to create or assign tasks.</p>
          <Link to="/projects" className="btn btn-primary mt-4">
            View Projects
          </Link>
        </div>
      )}
    </div>
  );
};

export default MyTasks;
