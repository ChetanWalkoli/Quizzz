const request = require('supertest');
const app = require('../src/server');
const Institution = require('../src/models/Institution');
const InstitutionMembership = require('../src/models/InstitutionMembership');
const InstitutionInvitation = require('../src/models/InstitutionInvitation');
const Classroom = require('../src/models/Classroom');
const ClassroomTeacher = require('../src/models/ClassroomTeacher');
const ClassroomEnrollment = require('../src/models/ClassroomEnrollment');
const Subject = require('../src/models/Subject');

describe('Phase 3.1: Security & Architecture Audit', () => {
  let seq = Date.now();
  async function registerUser(prefix) {
    seq++;
    const tag = `${prefix}_${seq}`;
    const res = await request(app).post('/api/auth/register').send({
      username: tag,
      email: `${tag}@audit.test`,
      password: 'Password123!',
    });
    if (!res.body.data) {
      throw new Error(`Registration failed for ${tag}: ${JSON.stringify(res.body)}`);
    }
    return { token: res.body.data.token, user: res.body.data.user };
  }

  async function createInstitution(adminToken, name, slug) {
    const res = await request(app)
      .post('/api/institutions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name, slug });
    return res.body.data;
  }

  async function inviteAndAccept(adminToken, instId, targetToken, email, role) {
    const inv = await request(app)
      .post(`/api/institutions/${instId}/invitations`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email, role });
    const acceptRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${targetToken}`)
      .send({ token: inv.body.data.inviteToken });
    return acceptRes;
  }

  // ─── 1. MULTI-ROLE PER INSTITUTION ───
  it('allows a teacher assigned to Classroom A to also be enrolled as student in Classroom B', async () => {
    const admin = await registerUser('mr_admin');
    const dualUser = await registerUser('mr_dual');

    // Create institution, invite dualUser as teacher
    const { institution } = await createInstitution(admin.token, 'Multi-Role Inst', 'multi-role');
    await inviteAndAccept(admin.token, institution._id, dualUser.token, dualUser.user.email, 'teacher');

    // Create two classrooms
    const clsARes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Classroom A' });
    const classroomA = clsARes.body.data;

    const clsBRes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Classroom B' });
    const classroomB = clsBRes.body.data;

    // Assign dualUser as teacher in Classroom A
    await request(app)
      .post(`/api/classrooms/${classroomA._id}/teachers`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ teacherId: dualUser.user.id });

    // Enroll dualUser as student in Classroom B (via direct enrollment record)
    await ClassroomEnrollment.create({
      institution: institution._id,
      classroom: classroomB._id,
      student: dualUser.user.id,
      status: 'active',
      history: [{ action: 'enrolled', at: new Date(), by: admin.user.id }],
    });

    // dualUser should access Classroom A as assigned teacher
    const accessA = await request(app)
      .get(`/api/classrooms/${classroomA._id}`)
      .set('Authorization', `Bearer ${dualUser.token}`);
    expect(accessA.status).toBe(200);
    expect(accessA.body.data.isAssignedTeacher).toBe(true);

    // dualUser should access Classroom B as enrolled student
    const accessB = await request(app)
      .get(`/api/classrooms/${classroomB._id}`)
      .set('Authorization', `Bearer ${dualUser.token}`);
    expect(accessB.status).toBe(200);
    expect(accessB.body.data.isEnrolledStudent).toBe(true);

    // Listing should show BOTH classrooms
    const listRes = await request(app)
      .get(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${dualUser.token}`);
    expect(listRes.status).toBe(200);
    const listedIds = listRes.body.data.map((c) => c._id);
    expect(listedIds).toContain(classroomA._id);
    expect(listedIds).toContain(classroomB._id);
  });

  // ─── 2. CLASSROOM JOIN EDGE CASES ───
  it('rejects joining an archived classroom and handles suspended membership', async () => {
    const admin = await registerUser('cj_admin');
    const student = await registerUser('cj_student');
    const suspended = await registerUser('cj_susp');

    const { institution } = await createInstitution(admin.token, 'Join Edge Inst', 'join-edge');

    // Create classroom, then archive it
    const clsRes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Archived Room' });
    const classroom = clsRes.body.data;

    await Classroom.findByIdAndUpdate(classroom._id, { status: 'archived' });

    // Student cannot join archived classroom
    const joinArchived = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ classCode: classroom.classCode });
    expect(joinArchived.status).toBe(404);

    // Create active classroom, pre-create suspended membership for user
    const cls2Res = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Active Room' });
    const classroom2 = cls2Res.body.data;

    await InstitutionMembership.create({
      institution: institution._id,
      user: suspended.user.id,
      role: 'student',
      status: 'suspended',
    });

    // Suspended member cannot join
    const joinSuspended = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${suspended.token}`)
      .send({ classCode: classroom2.classCode });
    expect(joinSuspended.status).toBe(403);
  });

  it('does not overwrite existing teacher membership when joining as student', async () => {
    const admin = await registerUser('jt_admin');
    const teacher = await registerUser('jt_teacher');

    const { institution } = await createInstitution(admin.token, 'TeachJoin Inst', 'teach-join');
    await inviteAndAccept(admin.token, institution._id, teacher.token, teacher.user.email, 'teacher');

    // Create classroom
    const clsRes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Join Test Room' });
    const classroom = clsRes.body.data;

    // Teacher joins classroom via code — membership should stay 'teacher'
    const joinRes = await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${teacher.token}`)
      .send({ classCode: classroom.classCode });
    expect(joinRes.status).toBe(201);

    const membership = await InstitutionMembership.findOne({
      institution: institution._id,
      user: teacher.user.id,
    });
    expect(membership.role).toBe('teacher'); // NOT overwritten to student
  });

  // ─── 3. INVITATION DOWNGRADE PROTECTION ───
  it('prevents accepting an invitation that would downgrade an existing higher role', async () => {
    const admin = await registerUser('id_admin');
    const admin2 = await registerUser('id_admin2');

    const { institution } = await createInstitution(admin.token, 'Downgrade Inst', 'downgrade');
    await inviteAndAccept(admin.token, institution._id, admin2.token, admin2.user.email, 'admin');

    // Create a teacher invitation for admin2 (who is already admin)
    const invRes = await request(app)
      .post(`/api/institutions/${institution._id}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: admin2.user.email, role: 'teacher' });
    expect(invRes.status).toBe(201);

    // admin2 accepts teacher invitation — should be REJECTED
    const acceptRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${admin2.token}`)
      .send({ token: invRes.body.data.inviteToken });
    expect(acceptRes.status).toBe(400);
    expect(acceptRes.body.error).toMatch(/cannot downgrade/i);

    // Verify role is still admin
    const membership = await InstitutionMembership.findOne({
      institution: institution._id,
      user: admin2.user.id,
    });
    expect(membership.role).toBe('admin');
  });

  it('allows accepting an invitation that upgrades an existing lower role', async () => {
    const admin = await registerUser('iu_admin');
    const student = await registerUser('iu_student');

    const { institution } = await createInstitution(admin.token, 'Upgrade Inst', 'upgrade');

    // Student joins via a classroom code first to get student membership
    const clsRes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Upgrade Room' });
    await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ classCode: clsRes.body.data.classCode });

    const preCheck = await InstitutionMembership.findOne({
      institution: institution._id,
      user: student.user.id,
    });
    expect(preCheck.role).toBe('student');

    // Now invite the student as teacher — should succeed (upgrade)
    const invRes = await request(app)
      .post(`/api/institutions/${institution._id}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: student.user.email, role: 'teacher' });
    const acceptRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ token: invRes.body.data.inviteToken });
    expect(acceptRes.status).toBe(200);

    const postCheck = await InstitutionMembership.findOne({
      institution: institution._id,
      user: student.user.id,
    });
    expect(postCheck.role).toBe('teacher');
  });

  // ─── 4. OWNER PROTECTION ───
  it('prevents demoting or removing the institution owner', async () => {
    const owner = await registerUser('op_owner');
    const admin2 = await registerUser('op_admin2');

    const { institution } = await createInstitution(owner.token, 'Owner Prot Inst', 'owner-prot');
    await inviteAndAccept(owner.token, institution._id, admin2.token, admin2.user.email, 'admin');

    // Find owner's membership
    const membersRes = await request(app)
      .get(`/api/institutions/${institution._id}/members`)
      .set('Authorization', `Bearer ${owner.token}`);
    const ownerMembership = membersRes.body.data.find(
      (m) => m.user._id === owner.user.id || m.user.email === owner.user.email
    );

    // admin2 tries to demote owner to teacher — should fail
    const demoteRes = await request(app)
      .patch(`/api/institutions/${institution._id}/members/${ownerMembership._id}`)
      .set('Authorization', `Bearer ${admin2.token}`)
      .send({ role: 'teacher' });
    expect(demoteRes.status).toBe(400);
    expect(demoteRes.body.error).toMatch(/owner/i);

    // admin2 tries to remove owner — should fail
    const removeRes = await request(app)
      .delete(`/api/institutions/${institution._id}/members/${ownerMembership._id}`)
      .set('Authorization', `Bearer ${admin2.token}`);
    expect(removeRes.status).toBe(400);
    expect(removeRes.body.error).toMatch(/owner/i);
  });

  // ─── 5. TENANT ISOLATION EXPANSION ───
  it('prevents cross-institution access on subjects and member endpoints', async () => {
    const adminA = await registerUser('ti_admina');
    const adminB = await registerUser('ti_adminb');

    const dataA = await createInstitution(adminA.token, 'TI Inst A', 'ti-inst-a');
    const dataB = await createInstitution(adminB.token, 'TI Inst B', 'ti-inst-b');

    // Create subject in Inst A
    const subjRes = await request(app)
      .post(`/api/institutions/${dataA.institution._id}/subjects`)
      .set('Authorization', `Bearer ${adminA.token}`)
      .send({ name: 'Physics', code: 'PHY101' });
    const subjectAId = subjRes.body.data._id;

    // adminB cannot list Inst A members
    const membersRes = await request(app)
      .get(`/api/institutions/${dataA.institution._id}/members`)
      .set('Authorization', `Bearer ${adminB.token}`);
    expect(membersRes.status).toBe(403);

    // adminB cannot list Inst A subjects
    const subjsRes = await request(app)
      .get(`/api/institutions/${dataA.institution._id}/subjects`)
      .set('Authorization', `Bearer ${adminB.token}`);
    expect(subjsRes.status).toBe(403);

    // adminB cannot list Inst A classrooms
    const clsRes = await request(app)
      .get(`/api/institutions/${dataA.institution._id}/classrooms`)
      .set('Authorization', `Bearer ${adminB.token}`);
    expect(clsRes.status).toBe(403);

    // adminB cannot list Inst A invitations
    const invRes = await request(app)
      .get(`/api/institutions/${dataA.institution._id}/invitations`)
      .set('Authorization', `Bearer ${adminB.token}`);
    expect(invRes.status).toBe(403);

    // adminB cannot update Inst A
    const updateRes = await request(app)
      .patch(`/api/institutions/${dataA.institution._id}`)
      .set('Authorization', `Bearer ${adminB.token}`)
      .send({ name: 'Hacked' });
    expect(updateRes.status).toBe(403);
  });

  // ─── 6. CONCURRENT JOIN (DUPLICATE ENROLLMENT) ───
  it('handles concurrent join attempts without creating duplicate enrollments', async () => {
    const admin = await registerUser('cjd_admin');
    const student = await registerUser('cjd_student');

    const { institution } = await createInstitution(admin.token, 'ConcJoin Inst', 'conc-join');
    const clsRes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'ConcJoin Room' });
    const classroom = clsRes.body.data;

    // Fire 3 concurrent join requests
    const results = await Promise.all([
      request(app)
        .post('/api/classrooms/join')
        .set('Authorization', `Bearer ${student.token}`)
        .send({ classCode: classroom.classCode }),
      request(app)
        .post('/api/classrooms/join')
        .set('Authorization', `Bearer ${student.token}`)
        .send({ classCode: classroom.classCode }),
      request(app)
        .post('/api/classrooms/join')
        .set('Authorization', `Bearer ${student.token}`)
        .send({ classCode: classroom.classCode }),
    ]);

    const successes = results.filter((r) => r.status === 201);
    const duplicates = results.filter((r) => r.status === 400);
    const errors = results.filter((r) => r.status === 500);

    // Exactly 1 success, rest are graceful 400 duplicates, ZERO 500 errors
    expect(successes.length).toBe(1);
    expect(duplicates.length).toBe(2);
    expect(errors.length).toBe(0);

    const enrollmentCount = await ClassroomEnrollment.countDocuments({
      classroom: classroom._id,
      student: student.user.id,
      status: 'active',
    });
    expect(enrollmentCount).toBe(1);
  });

  it('handles concurrent re-enrollment without duplicating history or returning 500', async () => {
    const admin = await registerUser('cre_admin');
    const student = await registerUser('cre_student');

    const { institution } = await createInstitution(admin.token, 'ConcRe Inst', 'conc-reenroll');
    const clsRes = await request(app)
      .post(`/api/institutions/${institution._id}/classrooms`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'ConcRe Room' });
    const classroom = clsRes.body.data;

    // Initial enroll + removal
    await request(app)
      .post('/api/classrooms/join')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ classCode: classroom.classCode });
    await request(app)
      .delete(`/api/classrooms/${classroom._id}/students/${student.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    // Fire 3 concurrent re-enrollment requests
    const results = await Promise.all([
      request(app)
        .post('/api/classrooms/join')
        .set('Authorization', `Bearer ${student.token}`)
        .send({ classCode: classroom.classCode }),
      request(app)
        .post('/api/classrooms/join')
        .set('Authorization', `Bearer ${student.token}`)
        .send({ classCode: classroom.classCode }),
      request(app)
        .post('/api/classrooms/join')
        .set('Authorization', `Bearer ${student.token}`)
        .send({ classCode: classroom.classCode }),
    ]);

    expect(results.filter((r) => r.status === 200).length).toBe(1);
    expect(results.filter((r) => r.status === 400).length).toBe(2);
    expect(results.filter((r) => r.status === 500).length).toBe(0);

    const enrollment = await ClassroomEnrollment.findOne({
      classroom: classroom._id,
      student: student.user.id,
    });
    expect(enrollment.status).toBe('active');
    expect(enrollment.history.map((h) => h.action)).toEqual(['enrolled', 'removed', 'reenrolled']);
  });

  // ─── 7. INVITATION REVOCATION & CONCURRENCY CONSISTENCY ───
  it('prevents accepting a revoked invitation', async () => {
    const admin = await registerUser('rv_admin');
    const user = await registerUser('rv_user');

    const { institution } = await createInstitution(admin.token, 'Revoke Inst', 'revoke-inst');

    const invRes = await request(app)
      .post(`/api/institutions/${institution._id}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: user.user.email, role: 'teacher' });
    const inviteToken = invRes.body.data.inviteToken;
    const invId = invRes.body.data.id;

    // Admin revokes the invitation
    await request(app)
      .delete(`/api/institutions/${institution._id}/invitations/${invId}`)
      .set('Authorization', `Bearer ${admin.token}`);

    // User tries to accept revoked invitation
    const acceptRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ token: inviteToken });
    expect(acceptRes.status).toBe(400);
    expect(acceptRes.body.error).toMatch(/revoked/i);
  });

  it('handles concurrent acceptance of the same invitation atomically', async () => {
    const admin = await registerUser('ci_admin');
    const invitee = await registerUser('ci_invitee');

    const { institution } = await createInstitution(admin.token, 'ConcInv Inst', 'conc-inv');
    const invRes = await request(app)
      .post(`/api/institutions/${institution._id}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: invitee.user.email, role: 'teacher' });
    const inviteToken = invRes.body.data.inviteToken;

    const results = await Promise.all([
      request(app)
        .post('/api/institutions/invitations/accept')
        .set('Authorization', `Bearer ${invitee.token}`)
        .send({ token: inviteToken }),
      request(app)
        .post('/api/institutions/invitations/accept')
        .set('Authorization', `Bearer ${invitee.token}`)
        .send({ token: inviteToken }),
      request(app)
        .post('/api/institutions/invitations/accept')
        .set('Authorization', `Bearer ${invitee.token}`)
        .send({ token: inviteToken }),
    ]);

    expect(results.filter((r) => r.status === 200).length).toBe(1);
    expect(results.filter((r) => r.status === 500).length).toBe(0);
    expect(
      await InstitutionMembership.countDocuments({ institution: institution._id, user: invitee.user.id })
    ).toBe(1);
  });

  it('does not consume invitation if membership persistence fails, allowing safe retry', async () => {
    const admin = await registerUser('ir_admin');
    const invitee = await registerUser('ir_invitee');

    const { institution } = await createInstitution(admin.token, 'InvRollback Inst', 'inv-rollback');
    const invRes = await request(app)
      .post(`/api/institutions/${institution._id}/invitations`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: invitee.user.email, role: 'teacher' });
    const inviteToken = invRes.body.data.inviteToken;
    const invId = invRes.body.data.id;

    // Simulate membership persistence failure (both inside tx attempt and fallback)
    const spy = vi
      .spyOn(InstitutionMembership, 'findOneAndUpdate')
      .mockRejectedValue(new Error('Simulated DB write failure'));

    const failRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${invitee.token}`)
      .send({ token: inviteToken });
    expect(failRes.status).toBe(500);

    spy.mockRestore();

    // Invitation must still be pending and not consumed
    const invDoc = await InstitutionInvitation.findById(invId);
    expect(invDoc.status).toBe('pending');
    expect(invDoc.acceptedBy).toBeNull();
    expect(invDoc.acceptedAt).toBeNull();

    // Retry succeeds cleanly
    const retryRes = await request(app)
      .post('/api/institutions/invitations/accept')
      .set('Authorization', `Bearer ${invitee.token}`)
      .send({ token: inviteToken });
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.membership.role).toBe('teacher');
  });

  // ─── 8. LAST-ADMIN CONCURRENCY (SIMULTANEOUS DEMOTION & REMOVAL) ───
  it('retains at least one active admin and protects owner during simultaneous demotion and removal', async () => {
    const owner = await registerUser('lac_owner');
    const admin2 = await registerUser('lac_adm2');
    const admin3 = await registerUser('lac_adm3');

    const { institution } = await createInstitution(owner.token, 'LastAdmin Conc', 'last-admin-conc');
    await inviteAndAccept(owner.token, institution._id, admin2.token, admin2.user.email, 'admin');
    await inviteAndAccept(owner.token, institution._id, admin3.token, admin3.user.email, 'admin');

    const membersRes = await request(app)
      .get(`/api/institutions/${institution._id}/members`)
      .set('Authorization', `Bearer ${owner.token}`);

    const mOwner = membersRes.body.data.find((m) => m.user.email === owner.user.email);
    const m2 = membersRes.body.data.find((m) => m.user.email === admin2.user.email);
    const m3 = membersRes.body.data.find((m) => m.user.email === admin3.user.email);

    // Simultaneously try to demote/remove owner, demote admin2, and remove admin3
    const [ownerDemote, adm2Demote, adm3Remove] = await Promise.all([
      request(app)
        .patch(`/api/institutions/${institution._id}/members/${mOwner._id}`)
        .set('Authorization', `Bearer ${admin2.token}`)
        .send({ role: 'student' }),
      request(app)
        .patch(`/api/institutions/${institution._id}/members/${m2._id}`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ role: 'teacher' }),
      request(app)
        .delete(`/api/institutions/${institution._id}/members/${m3._id}`)
        .set('Authorization', `Bearer ${owner.token}`),
    ]);

    expect(ownerDemote.status).toBe(400);

    const activeAdmins = await InstitutionMembership.countDocuments({
      institution: institution._id,
      role: 'admin',
      status: 'active',
    });
    expect(activeAdmins).toBeGreaterThanOrEqual(1);

    const ownerDoc = await InstitutionMembership.findById(mOwner._id);
    expect(ownerDoc.role).toBe('admin');
    expect(ownerDoc.status).toBe('active');
  });
});
