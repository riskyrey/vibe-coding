import { Elysia } from 'elysia';
import { userRoutes } from '../src/routes/users';
import { taskRoutes } from '../src/routes/tasks';
import { db } from '../src/db';
import { users, tasks } from '../src/db/schema';

const app = new Elysia()
  .onError(({ code, error, set }) => {
    if (code === 'VALIDATION') {
      set.status = 400;
      return { success: false, error: 'Validation Error', message: error.message };
    }
    set.status = 500;
    return { success: false, error: 'Internal Error', message: error.message };
  })
  .use(userRoutes)
  .use(taskRoutes);

async function runTests() {
  console.log('🧹 Cleaning database users and tasks...');
  await db.delete(tasks);
  await db.delete(users);

  console.log('🧪 Test 1: Create a User');
  const userPayload = { name: 'Alice Smith', email: 'alice@example.com' };
  const res1 = await app.handle(
    new Request('http://localhost/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userPayload),
    })
  );

  if (res1.status !== 200) {
    throw new Error(`Failed to create user. Status: ${res1.status}, Body: ${await res1.text()}`);
  }

  const createdUser = await res1.json();
  console.log('✅ User created:', createdUser);
  const userId = createdUser.id;

  console.log('🧪 Test 2: Get all Users');
  const res2 = await app.handle(new Request('http://localhost/users'));
  const allUsers = await res2.json();
  if (allUsers.length !== 1 || allUsers[0].id !== userId) {
    throw new Error(`Get users failed. Expected 1 user with id ${userId}, got: ${JSON.stringify(allUsers)}`);
  }
  console.log('✅ User listed successfully.');

  console.log('🧪 Test 3: Create a Task for User');
  const taskPayload = {
    title: 'Write project documentation',
    description: 'Explain API architecture and setup',
    priority: 'high',
    userId: userId,
  };
  const res3 = await app.handle(
    new Request('http://localhost/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskPayload),
    })
  );

  if (res3.status !== 200) {
    throw new Error(`Failed to create task. Status: ${res3.status}, Body: ${await res3.text()}`);
  }
  const createdTask = await res3.json();
  console.log('✅ Task created:', createdTask);
  const taskId = createdTask.id;

  console.log('🧪 Test 4: Create Task with Invalid Priority (Should fail)');
  const invalidTaskPayload = {
    title: 'Fail task',
    priority: 'ultra-high',
    userId: userId,
  };
  const res4 = await app.handle(
    new Request('http://localhost/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(invalidTaskPayload),
    })
  );
  if (res4.status !== 400) {
    throw new Error(`Expected failure status 400, got ${res4.status}`);
  }
  console.log('✅ Validation error handled successfully.');

  console.log('🧪 Test 5: Get Tasks filtered by priority=high');
  const res5 = await app.handle(new Request(`http://localhost/tasks?priority=high`));
  const highTasks = await res5.json();
  if (highTasks.length !== 1 || highTasks[0].id !== taskId) {
    throw new Error(`Filter failed. Expected task id ${taskId}, got: ${JSON.stringify(highTasks)}`);
  }
  console.log('✅ Tasks filtered successfully.');

  console.log('🧪 Test 6: Update Task Status');
  const res6 = await app.handle(
    new Request(`http://localhost/tasks/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' }),
    })
  );
  const updatedTask = await res6.json();
  if (updatedTask.status !== 'completed') {
    throw new Error(`Expected completed status, got: ${updatedTask.status}`);
  }
  console.log('✅ Task updated successfully.');

  console.log('\nAll tests passed successfully! 🎉');
  process.exit(0);
}

runTests().catch((e) => {
  console.error('❌ Test failed:', e);
  process.exit(1);
});
