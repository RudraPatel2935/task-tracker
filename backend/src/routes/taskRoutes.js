const express = require('express');

const router = express.Router();



router.get('/', async (req, res, next) => {
  try {
    const taskStore = req.app.locals.taskStore;
    const { status, sort, search } = req.query;
    const tasks = await taskStore.listTasks({ status, sort, search });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const taskStore = req.app.locals.taskStore;
    const { title, description, status, dueDate } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const task = await taskStore.createTask({
      title: title.trim(),
      description: description ? description.trim() : '',
      status,
      dueDate: dueDate || null,
    });

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
});


// Update a task by ID
router.put('/:id', async (req, res, next) => {
  try {
    const taskStore = req.app.locals.taskStore;
    const { id } = req.params;
    const { title, description, status, dueDate } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const task = await taskStore.updateTask(id, {
      title: title.trim(),
      description: description ? description.trim() : '',
      status,
      dueDate: dueDate || null,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
});


// Delete a task by ID 
router.delete('/:id', async (req, res, next) => {
  try {
    const taskStore = req.app.locals.taskStore;
    const { id } = req.params;
    const task = await taskStore.deleteTask(id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;