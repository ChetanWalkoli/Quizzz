const { test, expect } = require('@playwright/test');

test.describe('Quizzz Real-Backend Classroom E2E Flows', () => {
  test('real Express + MongoMemoryServer: admin creates institution & classroom, student joins via code, outsider is blocked', async ({ browser }) => {
    const suffix = Date.now();

    // 1. Admin registers via real backend
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();

    await adminPage.goto('/register');
    await adminPage.getByPlaceholder('h4ck3r').fill(`real_adm_${suffix}`);
    await adminPage.getByPlaceholder('user@quizzz.io').fill(`real_adm_${suffix}@e2e.test`);
    const admPasswords = adminPage.getByPlaceholder('••••••••');
    await admPasswords.nth(0).fill('Password123!');
    await admPasswords.nth(1).fill('Password123!');
    await adminPage.getByRole('button', { name: /register/i }).click();
    await adminPage.waitForURL('**/dashboard', { timeout: 15000 });

    // 2. Admin creates an institution on /classrooms
    await adminPage.goto('/classrooms');
    await expect(adminPage.getByText('CLASSROOM WORKSPACE')).toBeVisible({ timeout: 10000 });
    await adminPage.getByPlaceholder('Institution name').fill(`Real Academy ${suffix}`);
    await adminPage.getByRole('button', { name: /create institution/i }).click();
    await expect(adminPage.getByText(/Institution created/i)).toBeVisible({ timeout: 10000 });

    // Navigate to Institution Admin console via link
    await adminPage.getByRole('link', { name: /manage institution/i }).click();
    await adminPage.waitForURL(/\/institutions\/[a-f0-9]{24}/, { timeout: 15000 });
    const instUrl = adminPage.url();
    const institutionId = instUrl.split('/institutions/')[1];

    // 3. Admin creates a classroom and captures the real generated 8-char classCode
    await adminPage.getByPlaceholder(/Classroom name/i).fill('Real Networks 101');
    await adminPage.getByRole('button', { name: /create classroom/i }).click();
    await expect(adminPage.getByText(/Classroom created/i)).toBeVisible({ timeout: 10000 });
    await expect(adminPage.getByText('Real Networks 101')).toBeVisible();

    const codeMatch = (await adminPage.locator('body').innerText()).match(/Code:\s*([A-Z0-9]{8})/);
    expect(codeMatch).toBeTruthy();
    const realClassCode = codeMatch[1];

    // Capture real classroom ID from its link
    const clsLink = adminPage.locator('a[href^="/classrooms/"]').first();
    const clsHref = await clsLink.getAttribute('href');
    const classroomId = clsHref.split('/classrooms/')[1];

    // 4. Student registers in a fresh context and joins via real classCode
    const studentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();

    await studentPage.goto('/register');
    await studentPage.getByPlaceholder('h4ck3r').fill(`real_stu_${suffix}`);
    await studentPage.getByPlaceholder('user@quizzz.io').fill(`real_stu_${suffix}@e2e.test`);
    const stuPasswords = studentPage.getByPlaceholder('••••••••');
    await stuPasswords.nth(0).fill('Password123!');
    await stuPasswords.nth(1).fill('Password123!');
    await studentPage.getByRole('button', { name: /register/i }).click();
    await studentPage.waitForURL('**/dashboard', { timeout: 15000 });

    await studentPage.goto('/classrooms');
    await studentPage.getByPlaceholder('e.g. AB12CD34').fill(realClassCode);
    await studentPage.getByRole('button', { name: 'JOIN CLASSROOM' }).click();
    await expect(studentPage.getByText(/Enrolled in classroom/i)).toBeVisible({ timeout: 10000 });
    await expect(studentPage.getByText('Real Networks 101')).toBeVisible();

    // Student can open the enrolled classroom detail page
    await studentPage.goto(`/classrooms/${classroomId}`);
    await expect(studentPage.getByText('Real Networks 101')).toBeVisible({ timeout: 10000 });

    // 5. Outsider user (not in institution) is blocked from classroom and institution by real backend (403)
    const outsiderContext = await browser.newContext();
    const outsiderPage = await outsiderContext.newPage();

    await outsiderPage.goto('/register');
    await outsiderPage.getByPlaceholder('h4ck3r').fill(`real_out_${suffix}`);
    await outsiderPage.getByPlaceholder('user@quizzz.io').fill(`real_out_${suffix}@e2e.test`);
    const outPasswords = outsiderPage.getByPlaceholder('••••••••');
    await outPasswords.nth(0).fill('Password123!');
    await outPasswords.nth(1).fill('Password123!');
    await outsiderPage.getByRole('button', { name: /register/i }).click();
    await outsiderPage.waitForURL('**/dashboard', { timeout: 15000 });

    await outsiderPage.goto(`/classrooms/${classroomId}`);
    await expect(outsiderPage.getByText(/you do not belong to this institution/i)).toBeVisible({ timeout: 10000 });

    await outsiderPage.goto(`/institutions/${institutionId}`);
    await expect(outsiderPage.getByText(/active institution membership required/i)).toBeVisible({ timeout: 10000 });

    await adminContext.close();
    await studentContext.close();
    await outsiderContext.close();
  });
});
