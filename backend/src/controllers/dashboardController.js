const Project = require('../models/Project');
const Task = require('../models/Task');

// @desc    Get dashboard metrics
// @route   GET /api/dashboard
// @access  Private
exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find all projects the user is in
    const projects = await Project.find({
      $or: [
        { owner: userId },
        { 'members.user': userId }
      ]
    });

    const projectIds = projects.map(p => p._id);

    // Get stats for tasks assigned to the user
    const myTasks = await Task.find({ assignee: userId });
    const myTasksCount = myTasks.length;
    const myTodoCount = myTasks.filter(t => t.status === 'todo').length;
    const myInProgressCount = myTasks.filter(t => t.status === 'in_progress').length;
    const myDoneCount = myTasks.filter(t => t.status === 'done').length;

    // Get overdue tasks (dueDate exists, is past today, and status is not done)
    const today = new Date();
    const myOverdueTasks = myTasks.filter(t => 
      t.dueDate && new Date(t.dueDate) < today && t.status !== 'done'
    );
    const myOverdueCount = myOverdueTasks.length;

    // Get stats for all tasks in projects user belongs to (project-wide view)
    const allProjectTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignee', 'name email avatar')
      .populate('project', 'name')
      .sort({ updatedAt: -1 });

    const totalProjectTasks = allProjectTasks.length;
    const projectTodoCount = allProjectTasks.filter(t => t.status === 'todo').length;
    const projectInProgressCount = allProjectTasks.filter(t => t.status === 'in_progress').length;
    const projectDoneCount = allProjectTasks.filter(t => t.status === 'done').length;

    // Get upcoming tasks (due within next 7 days, not done)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(today.getDate() + 7);
    const upcomingTasks = allProjectTasks.filter(t => 
      t.dueDate && new Date(t.dueDate) >= today && new Date(t.dueDate) <= sevenDaysFromNow && t.status !== 'done'
    ).slice(0, 5);

    // Recent activity (e.g. 5 most recently updated tasks in user's projects)
    const recentActivity = allProjectTasks.slice(0, 5);

    res.status(200).json({
      success: true,
      stats: {
        projectsCount: projects.length,
        myTasks: {
          total: myTasksCount,
          todo: myTodoCount,
          inProgress: myInProgressCount,
          done: myDoneCount,
          overdue: myOverdueCount
        },
        projectTasks: {
          total: totalProjectTasks,
          todo: projectTodoCount,
          inProgress: projectInProgressCount,
          done: projectDoneCount
        }
      },
      upcomingTasks,
      recentActivity
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
