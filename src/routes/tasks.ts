import { Elysia, t } from 'elysia';
import { db } from '../db';
import { tasks, users } from '../db/schema';
import { and, eq } from 'drizzle-orm';

export const taskRoutes = new Elysia({ prefix: '/tasks' })
  .get('/', async ({ query }) => {
    const conditions = [];
    if (query.status) {
      conditions.push(eq(tasks.status, query.status));
    }
    if (query.priority) {
      conditions.push(eq(tasks.priority, query.priority));
    }
    if (query.userId) {
      conditions.push(eq(tasks.userId, query.userId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    return await db.query.tasks.findMany({
      where: whereClause,
      with: {
        user: true,
      },
    });
  }, {
    query: t.Object({
      status: t.Optional(t.Union([t.Literal('pending'), t.Literal('in_progress'), t.Literal('completed')])),
      priority: t.Optional(t.Union([t.Literal('low'), t.Literal('medium'), t.Literal('high')])),
      userId: t.Optional(t.Numeric()),
    }),
  })
  .get('/:id', async ({ params: { id }, error }) => {
    const task = await db.query.tasks.findFirst({
      where: eq(tasks.id, id),
      with: {
        user: true,
      },
    });
    if (!task) {
      return error(404, { message: `Task with id ${id} not found` });
    }
    return task;
  }, {
    params: t.Object({
      id: t.Numeric(),
    }),
  })
  .post('/', async ({ body, error }) => {
    // Check if the user exists
    const userExists = await db.query.users.findFirst({
      where: eq(users.id, body.userId),
    });
    if (!userExists) {
      return error(400, { message: `User with id ${body.userId} does not exist` });
    }

    const result = await db.insert(tasks).values({
      title: body.title,
      description: body.description ?? null,
      status: body.status ?? 'pending',
      priority: body.priority ?? 'medium',
      userId: body.userId,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    });
    const insertId = result[0].insertId;
    const newTask = await db.query.tasks.findFirst({
      where: eq(tasks.id, insertId),
      with: {
        user: true,
      },
    });
    return newTask;
  }, {
    body: t.Object({
      title: t.String({ minLength: 1, maxLength: 255 }),
      description: t.Optional(t.String()),
      status: t.Optional(t.Union([t.Literal('pending'), t.Literal('in_progress'), t.Literal('completed')])),
      priority: t.Optional(t.Union([t.Literal('low'), t.Literal('medium'), t.Literal('high')])),
      userId: t.Numeric(),
      dueDate: t.Optional(t.String()),
    }),
  })
  .put('/:id', async ({ params: { id }, body, error }) => {
    const existing = await db.query.tasks.findFirst({
      where: eq(tasks.id, id),
    });
    if (!existing) {
      return error(404, { message: `Task with id ${id} not found` });
    }

    if (body.userId !== undefined) {
      const userExists = await db.query.users.findFirst({
        where: eq(users.id, body.userId),
      });
      if (!userExists) {
        return error(400, { message: `User with id ${body.userId} does not exist` });
      }
    }

    const updateData: any = {};
    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.priority !== undefined) updateData.priority = body.priority;
    if (body.userId !== undefined) updateData.userId = body.userId;
    if (body.dueDate !== undefined) {
      updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    }

    await db.update(tasks).set(updateData).where(eq(tasks.id, id));

    const updated = await db.query.tasks.findFirst({
      where: eq(tasks.id, id),
      with: {
        user: true,
      },
    });
    return updated;
  }, {
    params: t.Object({
      id: t.Numeric(),
    }),
    body: t.Object({
      title: t.Optional(t.String({ minLength: 1, maxLength: 255 })),
      description: t.Optional(t.String()),
      status: t.Optional(t.Union([t.Literal('pending'), t.Literal('in_progress'), t.Literal('completed')])),
      priority: t.Optional(t.Union([t.Literal('low'), t.Literal('medium'), t.Literal('high')])),
      userId: t.Optional(t.Numeric()),
      dueDate: t.Optional(t.Nullable(t.String())),
    }),
  })
  .delete('/:id', async ({ params: { id }, error }) => {
    const existing = await db.query.tasks.findFirst({
      where: eq(tasks.id, id),
    });
    if (!existing) {
      return error(404, { message: `Task with id ${id} not found` });
    }
    await db.delete(tasks).where(eq(tasks.id, id));
    return { success: true, message: `Task with id ${id} successfully deleted` };
  }, {
    params: t.Object({
      id: t.Numeric(),
    }),
  });
