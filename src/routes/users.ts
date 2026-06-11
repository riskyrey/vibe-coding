import { Elysia, t } from 'elysia';
import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

export const userRoutes = new Elysia({ prefix: '/users' })
  .get('/', async () => {
    return await db.query.users.findMany({
      with: {
        tasks: true,
      },
    });
  })
  .get('/:id', async ({ params: { id }, error }) => {
    const user = await db.query.users.findFirst({
      where: eq(users.id, id),
      with: {
        tasks: true,
      },
    });
    if (!user) {
      return error(404, { message: `User with id ${id} not found` });
    }
    return user;
  }, {
    params: t.Object({
      id: t.Numeric(),
    }),
  })
  .post('/', async ({ body, error }) => {
    try {
      const result = await db.insert(users).values({
        name: body.name,
        email: body.email,
      });
      const insertId = result[0].insertId;
      const newUser = await db.query.users.findFirst({
        where: eq(users.id, insertId),
      });
      return newUser;
    } catch (err: any) {
      if (err.code === 'ER_DUP_ENTRY') {
        return error(409, { message: `User with email ${body.email} already exists` });
      }
      return error(500, { message: err.message || 'Internal Server Error' });
    }
  }, {
    body: t.Object({
      name: t.String({ minLength: 1, maxLength: 255 }),
      email: t.String({ pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' }),
    }),
  })
  .put('/:id', async ({ params: { id }, body, error }) => {
    const existing = await db.query.users.findFirst({
      where: eq(users.id, id),
    });
    if (!existing) {
      return error(404, { message: `User with id ${id} not found` });
    }
    try {
      await db.update(users)
        .set({
          name: body.name,
          email: body.email,
        })
        .where(eq(users.id, id));
      
      const updated = await db.query.users.findFirst({
        where: eq(users.id, id),
      });
      return updated;
    } catch (err: any) {
      if (err.code === 'ER_DUP_ENTRY') {
        return error(409, { message: `User with email ${body.email} already exists` });
      }
      return error(500, { message: err.message || 'Internal Server Error' });
    }
  }, {
    params: t.Object({
      id: t.Numeric(),
    }),
    body: t.Object({
      name: t.Optional(t.String({ minLength: 1, maxLength: 255 })),
      email: t.Optional(t.String({ pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$' })),
    }),
  })
  .delete('/:id', async ({ params: { id }, error }) => {
    const existing = await db.query.users.findFirst({
      where: eq(users.id, id),
    });
    if (!existing) {
      return error(404, { message: `User with id ${id} not found` });
    }
    await db.delete(users).where(eq(users.id, id));
    return { success: true, message: `User with id ${id} successfully deleted` };
  }, {
    params: t.Object({
      id: t.Numeric(),
    }),
  });
