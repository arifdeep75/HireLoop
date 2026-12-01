
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { toNodeHandler } from 'better-auth/node';

import db from './config/db.js';
import { auth } from './auth.js';
import { requireAuth } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors({
  origin: true,
  credentials: true,
}));

// Better Auth route — must be before express.json()
app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'HireLoop API is running!',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'HireLoop Backend is healthy!',
  });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({
    success: true,
    user: req.user,
    session: {
      id: req.auth.session.id,
      expiresAt: req.auth.session.expiresAt,
    },
  });
});

async function startServer() {
  try {
    const connection = await db.getConnection();
    console.log('MySQL database connected successfully!');
    connection.release();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`HireLoop server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);
  }
}

startServer();
