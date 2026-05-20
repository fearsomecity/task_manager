const Project = require('../models/Project');
const User = require('../models/User');
const Task = require('../models/Task');

// @desc    Get user's projects (owned or member of)
// @route   GET /api/projects
// @access  Private
exports.getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [
        { owner: req.user.id },
        { 'members.user': req.user.id }
      ]
    })
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: projects.length, projects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create project
// @route   POST /api/projects
// @access  Private
exports.createProject = async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ success: false, message: 'Please provide a project name' });
  }

  try {
    const project = await Project.create({
      name,
      description,
      owner: req.user.id,
      members: [
        {
          user: req.user.id,
          role: 'admin'
        }
      ]
    });

    const populatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(201).json({ success: true, project: populatedProject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single project details
// @route   GET /api/projects/:id
// @access  Private
exports.getProject = async (req, res) => {
  try {
    // req.project is already populated by checkProjectAccess middleware
    const project = await Project.findById(req.project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(200).json({ success: true, project, role: req.projectRole });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Private (Admin role in project)
exports.updateProject = async (req, res) => {
  const { name, description, status } = req.body;

  try {
    const project = req.project;
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (status) project.status = status;

    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(200).json({ success: true, project: updatedProject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete project
// @route   DELETE /api/projects/:id
// @access  Private (Owner only)
exports.deleteProject = async (req, res) => {
  try {
    // Only owner can delete project, check role/owner
    const isOwner = req.project.owner.toString() === req.user.id;
    if (!isOwner) {
      return res.status(403).json({ success: false, message: 'Only the project owner can delete this project' });
    }

    // Delete all tasks associated with this project
    await Task.deleteMany({ project: req.project._id });

    // Delete the project
    await Project.findByIdAndDelete(req.project._id);

    res.status(200).json({ success: true, message: 'Project and all associated tasks deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add member to project
// @route   POST /api/projects/:id/members
// @access  Private (Admin role in project)
exports.addMember = async (req, res) => {
  const { email, role } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: 'Please provide user email to add' });
  }

  try {
    const project = req.project;

    // Find user to add
    const userToAdd = await User.findOne({ email });
    if (!userToAdd) {
      return res.status(404).json({ success: false, message: 'User not found with this email' });
    }

    // Check if user is already a member
    const alreadyMember = project.members.some(
      (member) => member.user.toString() === userToAdd._id.toString()
    );

    if (alreadyMember) {
      return res.status(400).json({ success: false, message: 'User is already a member of this project' });
    }

    // Add user to project members
    project.members.push({
      user: userToAdd._id,
      role: role || 'member'
    });

    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(200).json({ success: true, project: updatedProject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove member from project
// @route   DELETE /api/projects/:id/members/:userId
// @access  Private (Admin role in project)
exports.removeMember = async (req, res) => {
  try {
    const project = req.project;
    const userIdToRemove = req.params.userId;

    // Cannot remove the project owner
    if (project.owner.toString() === userIdToRemove) {
      return res.status(400).json({ success: false, message: 'Cannot remove the project owner from members' });
    }

    // Check if user is a member
    const memberIndex = project.members.findIndex(
      (member) => member.user.toString() === userIdToRemove
    );

    if (memberIndex === -1) {
      return res.status(404).json({ success: false, message: 'User is not a member of this project' });
    }

    // Remove user
    project.members.splice(memberIndex, 1);
    await project.save();

    // Set all tasks assigned to this user in this project to unassigned
    await Task.updateMany(
      { project: project._id, assignee: userIdToRemove },
      { assignee: null }
    );

    const updatedProject = await Project.findById(project._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(200).json({ success: true, project: updatedProject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
