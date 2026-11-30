'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import GlowText from '@/components/ui/GlowText';
import { classroomAPI, institutionAPI, subjectAPI } from '@/lib/api';

export default function ClassroomDetailPage() {
  const params = useParams();
  const classroomId = params.id;

  const [classroom, setClassroom] = useState(null);
  const [students, setStudents] = useState([]);
  const [instSubjects, setInstSubjects] = useState([]);
  const [instTeachers, setInstTeachers] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const clsRes = await classroomAPI.getById(classroomId);
      const cls = clsRes.data;
      setClassroom(cls);

      const canManageSubjects = cls.myRole === 'admin' || cls.isAssignedTeacher;
      if (canManageSubjects) {
        const [studRes, subjRes] = await Promise.all([
          classroomAPI.listStudents(classroomId),
          subjectAPI.listByInstitution(cls.institution),
        ]);
        setStudents(studRes.data || []);
        setInstSubjects(subjRes.data || []);
      }

      if (cls.myRole === 'admin') {
        const memRes = await institutionAPI.listMembers(cls.institution);
        const teachers = (memRes.data || [])
          .filter((m) => m.role === 'teacher' && m.status === 'active' && m.user)
          .map((m) => m.user);
        setInstTeachers(teachers);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [classroomId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    if (!selectedTeacherId) return;
    setError('');
    setNotice('');
    try {
      await classroomAPI.assignTeacher(classroomId, selectedTeacherId);
      setSelectedTeacherId('');
      setNotice('Teacher assigned.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!selectedSubjectId) return;
    setError('');
    setNotice('');
    try {
      await classroomAPI.addSubject(classroomId, selectedSubjectId);
      setSelectedSubjectId('');
      setNotice('Subject linked to classroom.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <TerminalWindow title="CLASSROOM // LOADING">
          <div className="text-terminal-text-mid text-xs">[SYS] Loading classroom details...</div>
        </TerminalWindow>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <TerminalWindow title="ERROR" variant="error">
          <div className="text-terminal-error text-xs">{error || '[ERR] Classroom not found.'}</div>
        </TerminalWindow>
      </div>
    );
  }

  const isAdmin = classroom.myRole === 'admin';
  const canManage = isAdmin || classroom.isAssignedTeacher;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <GlowText color="green" size="xl" tag="h1" className="font-bold">
            {'>'} {classroom.name}
          </GlowText>
          <p className="text-terminal-text-dim text-xs mt-1">
            Role: {classroom.myRole.toUpperCase()}
            {classroom.academicYear ? ` • Term: ${classroom.academicYear}` : ''}
            {canManage ? ` • Join Code: ${classroom.classCode}` : ''}
          </p>
        </div>
        <Link href="/classrooms">
          <TerminalButton variant="ghost" size="sm">BACK TO CLASSROOMS</TerminalButton>
        </Link>
      </div>

      {error && <div className="border border-terminal-error/40 p-3 text-terminal-error text-xs">{error}</div>}
      {notice && <div className="border border-terminal-primary/40 p-3 text-terminal-primary text-xs">{notice}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TerminalWindow title="TEACHERS">
          {isAdmin && (
            <form onSubmit={handleAssignTeacher} className="flex gap-2 mb-4 pb-3 border-b border-terminal-border">
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="flex-1 bg-terminal-bg text-terminal-primary text-xs border border-terminal-border p-2"
              >
                <option value="">Select active teacher...</option>
                {instTeachers.map((t) => (
                  <option key={t._id} value={t._id}>{t.username} ({t.email})</option>
                ))}
              </select>
              <TerminalButton type="submit" size="sm">ASSIGN</TerminalButton>
            </form>
          )}
          {(classroom.teachers || []).length === 0 ? (
            <div className="text-terminal-text-dim text-xs">No teachers assigned yet.</div>
          ) : (
            <div className="space-y-2">
              {classroom.teachers.map((t) => (
                <div key={t._id} className="border border-terminal-border p-2 text-xs flex items-center justify-between">
                  <span className="text-terminal-primary">{t.username}</span>
                  {isAdmin && (
                    <TerminalButton
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await classroomAPI.removeTeacher(classroomId, t._id);
                        await loadData();
                      }}
                    >
                      REMOVE
                    </TerminalButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </TerminalWindow>

        <TerminalWindow title="CLASSROOM_SUBJECTS">
          {canManage && (
            <form onSubmit={handleAddSubject} className="flex gap-2 mb-4 pb-3 border-b border-terminal-border">
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="flex-1 bg-terminal-bg text-terminal-primary text-xs border border-terminal-border p-2"
              >
                <option value="">Link institution subject...</option>
                {instSubjects.map((s) => (
                  <option key={s._id} value={s._id}>[{s.code}] {s.name}</option>
                ))}
              </select>
              <TerminalButton type="submit" size="sm" variant="secondary">LINK</TerminalButton>
            </form>
          )}
          {(classroom.subjects || []).length === 0 ? (
            <div className="text-terminal-text-dim text-xs">No subjects linked to this classroom.</div>
          ) : (
            <div className="space-y-2">
              {classroom.subjects.map((s) => (
                <div key={s._id} className="border border-terminal-border p-2 text-xs flex items-center justify-between">
                  <span>
                    <span className="text-terminal-secondary font-bold mr-2">[{s.code}]</span>
                    <span className="text-terminal-primary">{s.name}</span>
                  </span>
                  {canManage && (
                    <TerminalButton
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await classroomAPI.removeSubject(classroomId, s._id);
                        await loadData();
                      }}
                    >
                      UNLINK
                    </TerminalButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </TerminalWindow>
      </div>

      {canManage && (
        <TerminalWindow title="ENROLLED_STUDENTS">
          {students.length === 0 ? (
            <div className="text-terminal-text-dim text-xs">
              No active students enrolled yet. Share join code <span className="text-terminal-secondary">{classroom.classCode}</span>.
            </div>
          ) : (
            <div className="space-y-2">
              {students.map((st) => (
                <div key={st.enrollmentId} className="border border-terminal-border p-2.5 text-xs flex items-center justify-between">
                  <div>
                    <span className="text-terminal-primary font-bold">{st.username}</span>
                    <span className="text-terminal-text-dim ml-2">({st.email})</span>
                  </div>
                  <TerminalButton
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      await classroomAPI.removeStudent(classroomId, st.studentId);
                      await loadData();
                    }}
                  >
                    REMOVE
                  </TerminalButton>
                </div>
              ))}
            </div>
          )}
        </TerminalWindow>
      )}
    </div>
  );
}
