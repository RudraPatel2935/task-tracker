const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const taskRoutes = require('./src/routes/taskRoutes');
const { createTaskStore } = require('./src/store/taskStore');

const app = express();
const port = process.env.PORT || 5000;
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/task-tracker';

app.locals.taskStore = createTaskStore({ useMongo: false });

app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Task Tracker API is running' });
});

app.use('/api/tasks', taskRoutes);

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Something went wrong',
  });
});

async function startServer() {
  try {
    await mongoose.connect(mongoUri);
    app.locals.taskStore = createTaskStore({ useMongo: true });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.warn(`MongoDB is unavailable, using local file storage instead: ${error.message}`);
  }

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error(error.message);
  process.exit(1);
});