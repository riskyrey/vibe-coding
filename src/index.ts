import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { userRoutes } from './routes/users';
import { taskRoutes } from './routes/tasks';

const port = process.env.PORT || 3000;

const app = new Elysia()
  .use(cors())
  .use(
    swagger({
      documentation: {
        info: {
          title: 'Vibe Coding Backend API',
          version: '1.0.0',
          description: 'A rich backend API for user and task management using Bun, Elysia, Drizzle, and MySQL',
        },
      },
    })
  )
  .onError(({ code, error, set }) => {
    console.error(`[Error] ${code}:`, error);
    
    if (code === 'VALIDATION') {
      set.status = 400;
      return {
        success: false,
        error: 'Validation Error',
        message: error.message,
      };
    }
    
    if (code === 'NOT_FOUND') {
      set.status = 404;
      return {
        success: false,
        error: 'Not Found',
        message: error.message,
      };
    }
    
    set.status = 500;
    return {
      success: false,
      error: 'Internal Server Error',
      message: error.message,
    };
  })
  .get('/', () => ({
    message: 'Welcome to Vibe Coding Backend API! Access API docs at /swagger',
    status: 'healthy',
  }))
  .use(userRoutes)
  .use(taskRoutes)
  .listen(port);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);
export type App = typeof app;
