const request = require('supertest');
const app = require('../src/server');
const Institution = require('../src/models/Institution');
const InstitutionMembership = require('../src/models/InstitutionMembership');
const InstitutionInvitation = require('../src/models/InstitutionInvitation');
const Classroom = require('../src/models/Classroom');
const ClassroomEnrollment = require('../src/models/ClassroomEnrollment');

describe('Phase 3: Classroom Foundation, Invitations, RBAC & IDOR Protection', () => {
  async function registerUser(username, email) {
    const res = await request(app).post('/api/auth/register').send({
      username,
      email,
      password: 'Password123!',
    });
    return { token: res.body.data.token, user: res.body.data.user };
  }

  it('creates an institution with creator as active admin and prevents duplicate slugs', async () => {
    const admin = await registerUser('inst_admin', 'admin@inst.edu');

    const res = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Alpha Academy', slug: 'alpha-academy' });

    expect(res.status).toBe(201);
    expect(res.body.data.institution.owner).toBe(admin.user.id);
    expect(res.body.data.membership.role).toBe('admin');
    expect(res.body.data.membership.status).toBe('active');

    const dup = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Alpha Two', slug: 'alpha-academy' });
    expect(dup.status).toBe(400);
  });

  it('enforces single-use, expiring, email-matched institution invitations', async () => {
    const admin = await registerUser('inv_admin', 'invadmin@inst.edu');
    const teacher = await registerUser('inv_teacher', 'teacher@inst.edu');
    const attacker = await registerUser('inv_attacker', 'attacker@inst.edu');

    const instRes = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Invite School', slug: 'invite-school' });
    const instId = instRes.body.data.institution._id;

    // Create invite for teacher@inst.edu
    const invRes = await request(app)
      .post(`/api/institutions/${instId}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: 'teacher@inst.edu', role: 'teacher' });
    expect(invRes.status).toBe(201);
    const { inviteToken } = invRes.body.data;
    expect(inviteToken).toBeTruthy();

    // Attacker with different email cannot accept stolen token
    const hijackRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${attacker.token}`)
      .send({ token: inviteToken });
    expect(hijackRes.status).toBe(403);

    // Intended teacher accepts token
    const acceptRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({ token: inviteToken });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.membership.role).toBe('teacher');

    // Replay of single-use token is rejected
    const replayRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({ token: inviteToken });
    expect(replayRes.status).toBe(400);

    // Expired token is rejected
    const expInv = await request(app)
      .post(`/api/institutions/${instId}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: 'attacker@inst.edu', role: 'student' });
    await InstitutionInvitation.findByIdAndUpdate(expInv.body.data.id, {
      expiresAt: new Date(Date.now() - 1000),
    });
    const expAccept = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${attacker.token}`)
      .send({ token: expInv.body.data.inviteToken });
    expect(expAccept.status).toBe(400);
  });

  it('prevents concurrent demotion/removal of the last active admin', async () => {
    const admin1 = await registerUser('adm1', 'adm1@inst.edu');
    const admin2 = await registerUser('adm2', 'adm2@inst.edu');

    const instRes = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${admin1.token}`)
      .send({ name: 'Admin Guard Inst', slug: 'admin-guard' });
    const instId = instRes.body.data.institution._id;

    const inv = await request(app)
      .post(`/api/institutions/${instId}/invitations`)
      .set('Authorization', `Bearer ${admin1.token}`)
      .send({ email: 'adm2@inst.edu', role: 'admin' });
    await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${admin2.token}`)
      .send({ token: inv.body.data.inviteToken });

    const membersRes = await request(app)
      .get(`/api/institutions/${instId}/members`)
      .set('Authorization', `Bearer ${admin1.token}`);
    const m1 = membersRes.body.data.find((m) => m.user.email === 'adm1@inst.edu');
    const m2 = membersRes.body.data.find((m) => m.user.email === 'adm2@inst.edu');

    // Attempt to demote both admins concurrently
    await Promise.all([
      request(app)
        .patch(`/api/institutions/${instId}/members/${m1._id}`)
        .set('Authorization', `Bearer ${admin1.token}`)
        .send({ role: 'teacher' }),
      request(app)
        .patch(`/api/institutions/${instId}/members/${m2._id}`)
        .set('Authorization', `Bearer ${admin1.token}`)
        .send({ role: 'teacher' }),
    ]);

    const activeAdmins = await InstitutionMembership.countDocuments({
      institution: instId,
      role: 'admin',
      status: 'active',
    });
    expect(activeAdmins).toBeGreaterThanOrEqual(1);
  });

  it('enforces cross-institution IDOR isolation, teacher assignments, classroom subjects, and student re-enrollment', async () => {
    const adminA = await registerUser('admin_a', 'admina@inst.edu');
    const adminB = await registerUser('admin_b', 'adminb@inst.edu');
    const teacherA = await registerUser('teach_a', 'teacha@inst.edu');
    const unassignedTeacher = await registerUser('teach_un', 'teachun@inst.edu');
    const studentA = await registerUser('stud_a', 'studa@inst.edu');

    // Create Inst A and Inst B
    const instARes = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${adminA.token}`)
      .send({ name: 'Inst A', slug: 'inst-a' });
    const instAId = instARes.body.data.institution._id;

    const instBRes = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${adminB.token}`)
      .send({ name: 'Inst B', slug: 'inst-b' });
    const instBId = instBRes.body.data.institution._id;

    // Add teacherA and unassignedTeacher to Inst A
    for (const t of [teacherA, unassignedTeacher]) {
      const inv = await request(app)
        .post(`/api/institutions/${instAId}/invitations`)
        .set('Authorization', `Bearer ${adminA.token}`)
        .send({ email: t.user.email, role: 'teacher' });
      await request(app)
        .post('/api/institutions/invitations/accept')
        .set('Authorization', `Bearer ${t.token}`)
        .send({ token: inv.body.data.inviteToken });
    }

    // Create Classroom in Inst A & Subjects in Inst A and Inst B
    const clsRes = await request(app)
      .post(`/api/institutions/${instAId}/classrooms`)
      .set('Authorization', `Bearer ${adminA.token}`)
      .send({ name: 'Networks 101', academicYear: '2026' });
    expect(clsRes.status).toBe(201);
    const classroom = clsRes.body.data;
    expect(classroom.classCode).toMatch(/^[A-Z0-9]{8}$/);

    const subjARes = await request(app)
      .post(`/api/institutions/${instAId}/subjects`)
      .set('Authorization', `Bearer ${adminA.token}`)
      .send({ name: 'Computer Networks', code: 'NET101' });
    const subjAId = subjARes.body.data._id;

    const subjBRes = await request(app)
      .post(`/api/institutions/${instBId}/subjects`)
      .set('Authorization', `Bearer ${adminB.token}`)
      .send({ name: 'Biology', code: 'BIO101' });
    const subjBId = subjBRes.body.data._id;

    // Cross-institution IDOR: adminB cannot view Inst A classroom
    const idorCls = await request(app)
      .get(`/api/classrooms/${classroom._id}`)
      .set('Authorization', `Bearer ${adminB.token}`);
    expect(idorCls.status).toBe(403);

    // Privilege escalation: teacher cannot self-assign to classroom
    const selfAssign = await request(app)
      .post(`/api/classrooms/${classroom._id}/teachers`)
      .set('Authorization', `Bearer ${teacherA.token}`)
      .send({ teacherId: teacherA.user.id });
    expect(selfAssign.status).toBe(403);

    // Admin A assigns teacherA
    const assignRes = await request(app)
      .post(`/api/classrooms/${classroom._id}/teachers`)
      .set('Authorization', `Bearer ${adminA.token}`)
      .send({ teacherId: teacherA.user.id });
    expect(assignRes.status).toBe(201);

    // Unassigned teacher cannot access classroom
    const unauthTeacherRes = await request(app)
      .get(`/api/classrooms/${classroom._id}`)
      .set('Authorization', `Bearer ${unassignedTeacher.token}`);
    expect(unauthTeacherRes.status).toBe(403);

    // Assigned teacher links Inst A subject (succeeds), cannot link Inst B subject (403)
    const linkOk = await request(app)
      .post(`/api/classrooms/${classroom._id}/subjects`)
      .set('Authorization', `Bearer ${teacherA.token}`)
      .send({ subjectId: subjAId });
    expect(linkOk.status).toBe(201);

    const linkCross = await request(app)
      .post(`/api/classrooms/${classroom._id}/subjects`)
      .set('Authorization', `Bearer ${teacherA.token}`)
      .send({ subjectId: subjBId });
    expect(linkCross.status).toBe(403);

    // Invalid join code rejected
    const badJoin = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${studentA.token}`)
      .send({ classCode: 'INVALID1' });
    expect(badJoin.status).toBe(404);

    // Student joins classroom
    const joinRes = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${studentA.token}`)
      .send({ classCode: classroom.classCode });
    expect(joinRes.status).toBe(201);

    // Duplicate enrollment rejected
    const dupJoin = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${studentA.token}`)
      .send({ classCode: classroom.classCode });
    expect(dupJoin.status).toBe(400);

    // Student privacy: student cannot access student roster
    const rosterForStudent = await request(app)
      .get(`/api/classrooms/${classroom._id}/students`)
      .set('Authorization', `Bearer ${studentA.token}`);
    expect(rosterForStudent.status).toBe(403);

    // Assigned teacher removes student -> preserves record as removed
    const removeStud = await request(app)
      .delete(`/api/classrooms/${classroom._id}/students/${studentA.user.id}`)
      .set('Authorization', `Bearer ${teacherA.token}`);
    expect(removeStud.status).toBe(200);

    // Student re-enrolls cleanly -> reactivates existing record and appends history
    const rejoinRes = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${studentA.token}`)
      .send({ classCode: classroom.classCode });
    expect(rejoinRes.status).toBe(200);

    const enrollment = await ClassroomEnrollment.findOne({
      classroom: classroom._id,
      student: studentA.user.id,
    });
    expect(enrollment.status).toBe('active');
    expect(enrollment.history.map((h) => h.action)).toEqual(['enrolled', 'removed', 'reenrolled']);

    // Safe archival: deleting classroom archives it instead of hard-deleting enrollment history
    const archiveRes = await request(app)
      .delete(`/api/classrooms/${classroom._id}`)
      .set('Authorization', `Bearer ${adminA.token}`);
    expect(archiveRes.status).toBe(200);
    const archivedCls = await Classroom.findById(classroom._id);
    expect(archivedCls.status).toBe('archived');
    expect(await ClassroomEnrollment.countDocuments({ classroom: classroom._id })).toBe(1);

    // Invalid ObjectId returns 400
    const badId = await request(app)
      .get('/api/classrooms/not-an-object-id')
      .set('Authorization', `Bearer ${adminA.token}`);
    expect(badId.status).toBe(400);
  });
});
