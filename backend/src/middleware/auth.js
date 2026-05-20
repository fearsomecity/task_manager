const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Project = require('../models/Project');

// Protect routes - JWT verification
exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }
};

// Check project access and user role
// requiredRoles is an array like ['admin'] or ['admin', 'member']
exports.checkProjectAccess = (requiredRoles = ['admin', 'member']) => {
  return async (req, res, next) => {
    try {
      // Find project ID from request params
      let projectId = req.params.projectId || req.params.id;

      // If we are looking at a task directly (e.g., PUT /api/tasks/:id)
      // we might need to find the project ID from the task first.
      // This is handled in the tasks controllers directly, or we can check here.
      if (!projectId && req.baseUrl.includes('tasks') && req.params.id) {
        const Task = require('../models/Task');
        const task = await Task.findById(req.params.id);
        if (!task) {
          return res.status(404).json({ success: false, message: 'Task not found' });
        }
        projectId = task.project;
        req.task = task; // save for controller use
      }

      if (!projectId) {
        return res.status(400).json({ success: false, message: 'Project ID is required' });
      }

      const project = await Project.findById(projectId);
      if (!project) {
        return res.status(404).json({ success: false, message: 'Project not found' });
      }

      // Check if user is the project owner
      const isOwner = project.owner.toString() === req.user.id;
      
      // Find user role in project
      const member = project.members.find(
        (m) => m.user.toString() === req.user.id
      );

      if (!isOwner && !member) {
        return res.status(403).json({
          success: false,
          message: 'You are not a member of this project',
        });
      }

      const userRole = isOwner ? 'admin' : member.role;

      // Verify role permissions
      if (!requiredRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required role: ${requiredRoles.join(' or ')}. Your role: ${userRole}`,
        });
      }

      // Save project and user's role on the request object
      req.project = project;
      req.projectRole = userRole;

      next();
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Server error checkProjectAccess' });
    }
  };
};
