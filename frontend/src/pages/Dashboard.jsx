import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import { 
  FolderGit2, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ListTodo, 
  TrendingUp, 
  Calendar,
  ChevronRight,
  Loader2,
  RefreshCw
} from 'lucide-react';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dashboard');
      if (response.data.success) {
        setData(response.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard metrics. Please reload.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="loading-container flex-center">
        <Loader2 size={40} className="animate-spin text-accent" />
        <p>Analyzing workspace telemetry...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-state-container flex-center">
        <AlertTriangle size={48} className="text-rose" />
        <h3>Error Loading Dashboard</h3>
        <p>{error}</p>
        <button onClick={fetchDashboardData} className="btn btn-secondary flex-center gap-2">
          <RefreshCw size={16} />
          Retry
        </button>
      </div>
    );
  }

  const { stats, upcomingTasks, recentActivity } = data || {};
  const myTasks = stats?.myTasks || { total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0 };
  
  // Calculate completion percentage
  const completionPercentage = myTasks.total > 0 
    ? Math.round((myTasks.done / myTasks.total) * 100) 
    : 0;

  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-rose';
      case 'medium': return 'text-amber';
      case 'low': return 'text-emerald';
      default: return '';
    }
  };

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="dashboard-header flex-between">
        <div>
          <h1 className="page-title">Personal Workspace</h1>
          <p className="page-subtitle">Real-time overview of your tasks and projects</p>
        </div>
        <button onClick={fetchDashboardData} className="btn btn-secondary flex-center gap-2">
          <RefreshCw size={16} />
          Sync Data
        </button>
      </div>

      {/* Grid of Key Stats */}
      <div className="stats-grid">
        {/* Total Projects */}
        <div className="glass-card stat-card flex-between">
          <div>
            <span className="stat-label">Total Projects</span>
            <h2 className="stat-value">{stats?.projectsCount || 0}</h2>
            <Link to="/projects" className="stat-link flex-center">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="stat-icon-wrapper cyan">
            <FolderGit2 size={24} />
          </div>
        </div>

        {/* Assigned Tasks */}
        <div className="glass-card stat-card flex-between">
          <div>
            <span className="stat-label">My Active Tasks</span>
            <h2 className="stat-value">{myTasks.total - myTasks.done}</h2>
            <span className="stat-subtext">{myTasks.done} completed</span>
          </div>
          <div className="stat-icon-wrapper indigo">
            <ListTodo size={24} />
          </div>
        </div>

        {/* Overdue */}
        <div className="glass-card stat-card flex-between">
          <div>
            <span className="stat-label">Overdue Tasks</span>
            <h2 className="stat-value text-rose">{myTasks.overdue}</h2>
            <span className="stat-subtext">Needs immediate action</span>
          </div>
          <div className="stat-icon-wrapper rose">
            <AlertTriangle size={24} />
          </div>
        </div>

        {/* Completion Progress */}
        <div className="glass-card stat-card flex-between">
          <div>
            <span className="stat-label">Completion Rate</span>
            <h2 className="stat-value text-emerald">{completionPercentage}%</h2>
            <div className="progress-bar-container">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
          </div>
          <div className="stat-icon-wrapper emerald">
            <CheckSquareIcon size={24} />
          </div>
        </div>
      </div>

      {/* Two Column Section */}
      <div className="dashboard-sections-grid">
        {/* Left Side: Overdue & Upcoming */}
        <div className="dashboard-section-col">
          <div className="glass-panel section-panel">
            <div className="panel-header">
              <Calendar size={18} className="text-amber" />
              <h3>Upcoming Deadlines</h3>
            </div>
            
            {upcomingTasks && upcomingTasks.length > 0 ? (
              <div className="task-mini-list">
                {upcomingTasks.map(task => (
                  <div key={task._id} className="task-mini-item flex-between">
                    <div>
                      <div className="task-mini-title-row">
                        <Link to={`/projects/${task.project}`} className="task-project-tag">
                          {task.project?.name || 'Project'}
                        </Link>
                        <h4 className="task-mini-title">{task.title}</h4>
                      </div>
                      <div className="task-mini-meta">
                        <span className={`task-priority ${getPriorityColor(task.priority)}`}>
                          ● {task.priority}
                        </span>
                        <span className="task-due flex-center">
                          <Clock size={12} /> {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                    <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-panel-state flex-center">
                <CheckCircle2 size={36} className="text-emerald" />
                <p>No upcoming deadlines this week!</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Recent Activity */}
        <div className="dashboard-section-col">
          <div className="glass-panel section-panel">
            <div className="panel-header">
              <TrendingUp size={18} className="text-cyan" />
              <h3>Recent Project Activity</h3>
            </div>

            {recentActivity && recentActivity.length > 0 ? (
              <div className="activity-list">
                {recentActivity.map(activity => (
                  <div key={activity._id} className="activity-item">
                    <div className="activity-bullet"></div>
                    <div className="activity-content">
                      <p className="activity-text">
                        Task <strong className="text-primary">{activity.title}</strong> in{' '}
                        <Link to={`/projects/${activity.project?._id}`} className="activity-project-link">
                          {activity.project?.name}
                        </Link>{' '}
                        was updated to <span className={`badge badge-${activity.status} badge-sm`}>{activity.status.replace('_', ' ')}</span>
                      </p>
                      <span className="activity-time">
                        {new Date(activity.updatedAt).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })} - {new Date(activity.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-panel-state flex-center">
                <ListTodo size={36} className="text-muted" />
                <p>No recent activity logged.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Quick helper icon for the rate card since we use lucide
const CheckSquareIcon = ({ size }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check-square">
      <polyline points="9 11 12 14 22 4"/>
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  );
};

export default Dashboard;
