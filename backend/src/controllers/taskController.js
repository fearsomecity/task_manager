const Task = require('../models/Task');
const Project = require('../models/Project');

// @desc    Get all tasks for a project
// @route   GET /api/projects/:projectId/tasks
// @access  Private (Member or Admin of project)
exports.getProjectTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ project: req.project._id })
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create task
// @route   POST /api/projects/:projectId/tasks
// @access  Private (Admin of project)
exports.createTask = async (req, res) => {
  const { title, description, assignee, priority, dueDate } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: 'Please provide task title' });
  }

  try {
    // Check if assignee is member of project
    if (assignee) {
      const isMember = req.project.members.some(
        (m) => m.user.toString() === assignee.toString()
      );
      const isOwner = req.project.owner.toString() === assignee.toString();

      if (!isMember && !isOwner) {
        return res.status(400).json({ success: false, message: 'Assignee must be a member of the project' });
      }
    }

    const task = await Task.create({
      title,
      description,
      project: req.project._id,
      assignee: assignee || null,
      createdBy: req.user.id,
      priority: priority || 'medium',
      dueDate: dueDate || null,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.status(201).json({ success: true, task: populatedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private (Member or Admin)
exports.updateTask = async (req, res) => {
  const { title, description, assignee, status, priority, dueDate } = req.body;

  try {
    // Check project access for the project this task belongs to
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const project = await Project.findById(task.project);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Associated project not found' });
    }

    // Check if current user is owner or member of this project
    const isOwner = project.owner.toString() === req.user.id;
    const member = project.members.find(
      (m) => m.user.toString() === req.user.id
    );

    if (!isOwner && !member) {
      return res.status(403).json({ success: false, message: 'Access denied to this project' });
    }

    const userRole = isOwner ? 'admin' : member.role;

    // RBAC: Admin can edit everything. Member can edit status and assignee (self assignment), or add details.
    if (userRole === 'admin') {
      if (title) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority) task.priority = priority;
      if (dueDate !== undefined) task.dueDate = dueDate;
      
      if (assignee !== undefined) {
        if (assignee) {
          // Check if new assignee is project member
          const isAssigneeMember = project.members.some(
            (m) => m.user.toString() === assignee.toString()
          );
          const isAssigneeOwner = project.owner.toString() === assignee.toString();
          if (!isAssigneeMember && !isAssigneeOwner) {
            return res.status(400).json({ success: false, message: 'Assignee must be a member of the project' });
          }
          task.assignee = assignee;
        } else {
          task.assignee = null;
        }
      }
      if (status) task.status = status;
    } else {
      // Member can only change status
      if (status) {
        task.status = status;
      }
      // If member tries to change title/priority/assignee/dueDate, return error
      if (title || description !== undefined || priority || dueDate !== undefined || assignee !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Only Project Admins can edit task core details (title, description, assignee, priority, due date). Members can only update status.',
        });
      }
    }

    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.status(200).json({ success: true, task: updatedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin role in project)
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const project = await Project.findById(task.project);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Associated project not found' });
    }

    // Role check: Admin only
    const isOwner = project.owner.toString() === req.user.id;
    const member = project.members.find(
      (m) => m.user.toString() === req.user.id
    );

    if (!isOwner && (!member || member.role !== 'admin')) {
      return res.status(403).json({ success: false, message: 'Only Project Admins can delete tasks' });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get my assigned tasks
// @route   GET /api/tasks/my
// @access  Private
exports.getMyTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ assignee: req.user.id })
      .populate('project', 'name description')
      .populate('createdBy', 'name email avatar')
      .sort({ dueDate: 1 });

    res.status(200).json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
