const { test, expect } = require('@playwright/test');

test.describe('Quizzz Classroom E2E Flows', () => {
  test('blocks unauthenticated access to /classrooms with login/register prompt', async ({ page }) => {
    await page.goto('/classrooms');
    await expect(page.getByText('ACCESS_REQUIRED')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: 'LOGIN' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'REGISTER' })).toBeVisible();
  });

  test('admin creates institution and classroom, student joins via code, and unauthorized access is blocked', async ({ page }) => {
    const institutions = [];
    const classrooms = [];
    let currentUser = {
      id: 'user_admin_1',
      username: 'e2e_admin',
      email: 'admin@e2e.edu',
      xp: 0,
      level: 1,
    };

    // Intercept backend API calls so Playwright tests the real Next.js UI without requiring a live MongoDB server
    await page.route('**/api/**', async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      const method = route.request().method();

      if (path === '/api/auth/me' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: currentUser }),
        });
      }

      if (path === '/api/institutions' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: institutions }),
        });
      }

      if (path === '/api/institutions' && method === 'POST') {
        const body = route.request().postDataJSON();
        const newInst = {
          _id: 'inst_e2e_1',
          name: body.name,
          slug: 'e2e-academy',
          description: body.description || '',
          owner: currentUser.id,
          status: 'active',
          myRole: 'admin',
        };
        institutions.push(newInst);
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { institution: newInst, membership: { role: 'admin', status: 'active' } },
          }),
        });
      }

      if (path === '/api/institutions/inst_e2e_1' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: institutions[0] }),
        });
      }

      if (path === '/api/institutions/inst_e2e_1/classrooms' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: classrooms }),
        });
      }

      if (path === '/api/institutions/inst_e2e_1/classrooms' && method === 'POST') {
        const body = route.request().postDataJSON();
        const cls = {
          _id: 'cls_e2e_1',
          institution: 'inst_e2e_1',
          name: body.name,
          academicYear: body.academicYear || '2026',
          classCode: 'AB12CD34',
          status: 'active',
        };
        classrooms.push(cls);
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: cls }),
        });
      }

      if (path === '/api/institutions/inst_e2e_1/subjects' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
      }

      if (path === '/api/institutions/inst_e2e_1/members' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: [{ _id: 'mem_1', user: currentUser, role: 'admin', status: 'active' }],
          }),
        });
      }

      if (path === '/api/institutions/inst_e2e_1/invitations' && method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: [] }),
        });
      }

      if (path === '/api/classrooms/join' && method === 'POST') {
        const body = route.request().postDataJSON();
        if (body.classCode === 'AB12CD34') {
          return route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify({
              success: true,
              message: '[OK] Enrolled in classroom.',
              data: { classroom: classrooms[0], enrollment: { status: 'active' } },
            }),
          });
        }
        return route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, error: '[ERR] Classroom not found for this code.' }),
        });
      }

      if (path === '/api/classrooms/forbidden_cls_999' && method === 'GET') {
        return route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            error: '[ERR] Forbidden: you do not have access to this classroom.',
          }),
        });
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    // Seed authenticated token in localStorage before loading /classrooms
    await page.addInitScript(() => {
      localStorage.setItem('qf_token', 'e2e_mock_jwt_token');
    });

    await page.goto('/classrooms');
    await expect(page.getByText('CLASSROOM WORKSPACE')).toBeVisible({ timeout: 10000 });

    // 1. Admin creates institution
    await page.getByPlaceholder('Institution name').fill('E2E Academy');
    await page.getByRole('button', { name: /create institution/i }).click();
    await expect(page.getByText(/Institution created/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('E2E Academy', { exact: true })).toBeVisible();

    // 2. Navigate to institution admin page and create a classroom
    await page.goto('/institutions/inst_e2e_1');
    await expect(page.getByText('E2E Academy').first()).toBeVisible({ timeout: 10000 });
    await page.getByPlaceholder(/Classroom name/i).fill('Cybersecurity 101');
    await page.getByRole('button', { name: /create classroom/i }).click();
    await expect(page.getByText(/Classroom created/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Cybersecurity 101')).toBeVisible();
    await expect(page.getByText('AB12CD34')).toBeVisible();

    // 3. Switch to student context and join via classCode on /classrooms
    currentUser = {
      id: 'user_student_1',
      username: 'e2e_student',
      email: 'student@e2e.edu',
      xp: 0,
      level: 1,
    };
    await page.goto('/classrooms');
    await page.getByPlaceholder('e.g. AB12CD34').fill('AB12CD34');
    await page.getByRole('button', { name: 'JOIN CLASSROOM' }).click();
    await expect(page.getByText(/Enrolled in classroom/i)).toBeVisible({ timeout: 10000 });

    // 4. Unauthorized classroom access displays error and blocks view
    await page.goto('/classrooms/forbidden_cls_999');
    await expect(page.getByText(/Forbidden: you do not have access to this classroom/i)).toBeVisible({ timeout: 10000 });
  });
});
