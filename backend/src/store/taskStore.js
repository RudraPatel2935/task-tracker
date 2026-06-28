const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const Task = require('../models/Task');

const dataDir = path.join(__dirname, '../../data');
const dataFile = path.join(dataDir, 'tasks.json');


// Normalize task data to ensure consistent format for storage
function normalizeTask(task) {
  return {
    ...task,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
    createdAt: new Date(task.createdAt).toISOString(),
    updatedAt: new Date(task.updatedAt).toISOString(),
  };
}


// Validate task input for both file and MongoDB storage
function validateTaskInput(taskInput) {
  if (!taskInput.title || !taskInput.title.trim()) {
    throw new Error('Title is required');
  }

  if (taskInput.title.trim().length > 100) {
    throw new Error('Title must be 100 characters or less');
  }

  if (taskInput.description && taskInput.description.trim().length > 300) {
    throw new Error('Description must be 300 characters or less');
  }

  if (taskInput.status && !['todo', 'in-progress', 'done'].includes(taskInput.status)) {
    throw new Error('Invalid status value');
  }
}

async function readFileTasks() {
  try {
    const raw = await fs.readFile(dataFile, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

async function writeFileTasks(tasks) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(tasks, null, 2), 'utf8');
}

// Create a task store that uses either file storage or MongoDB based on the configuration
function createFileStore() {
  return {
    async listTasks({ status, sort, search }) {
      const tasks = await readFileTasks();
      let filteredTasks = [...tasks];

      if (status && ['todo', 'in-progress', 'done'].includes(status)) {
        filteredTasks = filteredTasks.filter((task) => task.status === status);
      }

      if (search) {
        const searchTerm = search.toLowerCase();
        filteredTasks = filteredTasks.filter((task) => task.title.toLowerCase().includes(searchTerm));
      }

      filteredTasks.sort((left, right) => {
        const leftDate = new Date(left.createdAt).getTime();
        const rightDate = new Date(right.createdAt).getTime();
        return sort === 'oldest' ? leftDate - rightDate : rightDate - leftDate;
      });

      return filteredTasks.map(normalizeTask);
    },

    async createTask(taskInput) {
      validateTaskInput(taskInput);

      const tasks = await readFileTasks();
      const now = new Date().toISOString();
      const task = normalizeTask({
        _id: randomUUID(),
        title: taskInput.title.trim(),
        description: taskInput.description ? taskInput.description.trim() : '',
        status: taskInput.status || 'todo',
        dueDate: taskInput.dueDate || null,
        createdAt: now,
        updatedAt: now,
      });

      tasks.push(task);
      await writeFileTasks(tasks);

      return task;
    },

    async updateTask(id, taskInput) {
      validateTaskInput(taskInput);

      const tasks = await readFileTasks();
      const taskIndex = tasks.findIndex((task) => task._id === id);

      if (taskIndex === -1) {
        return null;
      }

      const updatedTask = normalizeTask({
        ...tasks[taskIndex],
        title: taskInput.title.trim(),
        description: taskInput.description ? taskInput.description.trim() : '',
        status: taskInput.status || 'todo',
        dueDate: taskInput.dueDate || null,
        updatedAt: new Date().toISOString(),
      });

      tasks[taskIndex] = updatedTask;
      await writeFileTasks(tasks);

      return updatedTask;
    },

    async deleteTask(id) {
      const tasks = await readFileTasks();
      const taskIndex = tasks.findIndex((task) => task._id === id);

      if (taskIndex === -1) {
        return null;
      }

      const [deletedTask] = tasks.splice(taskIndex, 1);
      await writeFileTasks(tasks);

      return normalizeTask(deletedTask);
    },
  };
}


// Create a task store that uses MongoDB for storage
function createMongoStore() {
  return {
    async listTasks({ status, sort, search }) {
      const filter = {};

      if (status && ['todo', 'in-progress', 'done'].includes(status)) {
        filter.status = status;
      }

      if (search) {
        filter.title = { $regex: search, $options: 'i' };
      }

      const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
      return Task.find(filter).sort(sortOption);
    },

    async createTask(taskInput) {
      validateTaskInput(taskInput);

      return Task.create({
        title: taskInput.title.trim(),
        description: taskInput.description ? taskInput.description.trim() : '',
        status: taskInput.status,
        dueDate: taskInput.dueDate || null,
      });
    },

    async updateTask(id, taskInput) {
      validateTaskInput(taskInput);

      return Task.findByIdAndUpdate(
        id,
        {
          title: taskInput.title.trim(),
          description: taskInput.description ? taskInput.description.trim() : '',
          status: taskInput.status,
          dueDate: taskInput.dueDate || null,
        },
        { new: true, runValidators: true }
      );
    },

    async deleteTask(id) {
      return Task.findByIdAndDelete(id);
    },
  };
}

// Create a task store based on the configuration (file storage or MongoDB)
function createTaskStore({ useMongo }) {
  return useMongo ? createMongoStore() : createFileStore();
}

module.exports = { createTaskStore };