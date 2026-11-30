'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import GlowText from '@/components/ui/GlowText';
import { institutionAPI, classroomAPI, subjectAPI } from '@/lib/api';

export default function InstitutionAdminPage() {
  const params = useParams();
  const institutionId = params.id;

  const [institution, setInstitution] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Forms
  const [clsName, setClsName] = useState('');
  const [clsYear, setClsYear] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('teacher');
  const [lastToken, setLastToken] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const instRes = await institutionAPI.getById(institutionId);
      setInstitution(instRes.data);
      const [clsRes, subjRes] = await Promise.all([
        classroomAPI.listByInstitution(institutionId),
        subjectAPI.listByInstitution(institutionId),
      ]);
      setClassrooms(clsRes.data || []);
      setSubjects(subjRes.data || []);

      if (instRes.data?.myRole === 'admin') {
        const [memRes, invRes] = await Promise.all([
          institutionAPI.listMembers(institutionId),
          institutionAPI.listInvitations(institutionId),
        ]);
        setMembers(memRes.data || []);
        setInvitations(invRes.data || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [institutionId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateClassroom = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await classroomAPI.create(institutionId, { name: clsName.trim(), academicYear: clsYear.trim() });
      setClsName('');
      setClsYear('');
      setNotice('Classroom created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateInvitation = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLastToken('');
    try {
      const res = await institutionAPI.createInvitation(institutionId, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setInviteEmail('');
      setLastToken(res.data?.inviteToken || '');
      setNotice('Invitation token generated. Share it directly with the invitee.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await subjectAPI.create(institutionId, { name: subjName.trim(), code: subjCode.trim() });
      setSubjName('');
      setSubjCode('');
      setNotice('Subject created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <TerminalWindow title="INSTITUTION // LOADING">
          <div className="text-terminal-text-mid text-xs">[SYS] Loading institution console...</div>
        </TerminalWindow>
      </div>
    );
  }

  if (!institution) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <TerminalWindow title="ERROR" variant="error">
          <div className="text-terminal-error text-xs">{error || '[ERR] Institution unavailable.'}</div>
        </TerminalWindow>
      </div>
    );
  }

  const isAdmin = institution.myRole === 'admin';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <GlowText color="green" size="xl" tag="h1" className="font-bold">
            {'>'} {institution.name}
          </GlowText>
          <p className="text-terminal-text-dim text-xs mt-1">
            Slug: {institution.slug} • Role: {institution.myRole.toUpperCase()}
          </p>
        </div>
        <Link href="/classrooms">
          <TerminalButton variant="ghost" size="sm">BACK TO CLASSROOMS</TerminalButton>
        </Link>
      </div>

      {error && <div className="border border-terminal-error/40 p-3 text-terminal-error text-xs">{error}</div>}
      {notice && <div className="border border-terminal-primary/40 p-3 text-terminal-primary text-xs">{notice}</div>}
      {lastToken && (
        <div className="border border-terminal-secondary/50 p-3 text-xs space-y-1">
          <div className="text-terminal-secondary font-bold">INVITE TOKEN (COPY & SHARE MANUALLY):</div>
          <code className="text-terminal-primary break-all block">{lastToken}</code>
        </div>
      )}

      {/* Classrooms & Subjects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TerminalWindow title="CLASSROOMS">
          {isAdmin && (
            <form onSubmit={handleCreateClassroom} className="space-y-2 mb-4 pb-4 border-b border-terminal-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={clsName}
                  onChange={(e) => setClsName(e.target.value)}
                  placeholder="Classroom name (e.g. CS-101)"
                  required
                  className="terminal-input text-xs border border-terminal-border p-2"
                />
                <input
                  type="text"
                  value={clsYear}
                  onChange={(e) => setClsYear(e.target.value)}
                  placeholder="Academic year (optional)"
                  className="terminal-input text-xs border border-terminal-border p-2"
                />
              </div>
              <TerminalButton type="submit" size="sm">CREATE CLASSROOM</TerminalButton>
            </form>
          )}
          {classrooms.length === 0 ? (
            <div className="text-terminal-text-dim text-xs">No active classrooms.</div>
          ) : (
            <div className="space-y-2">
              {classrooms.map((cls) => (
                <div key={cls._id} className="border border-terminal-border p-3 flex items-center justify-between gap-2">
                  <div>
                    <Link href={`/classrooms/${cls._id}`} className="text-terminal-primary text-xs font-bold hover:underline">
                      {cls.name}
                    </Link>
                    <div className="text-terminal-text-dim text-[11px]">
                      Join Code: <span className="text-terminal-secondary">{cls.classCode}</span>
                    </div>
                  </div>
                  {isAdmin && (
                    <TerminalButton
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await classroomAPI.archive(cls._id);
                        await loadAll();
                      }}
                    >
                      ARCHIVE
                    </TerminalButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </TerminalWindow>

        <TerminalWindow title="SUBJECTS">
          {isAdmin && (
            <form onSubmit={handleCreateSubject} className="space-y-2 mb-4 pb-4 border-b border-terminal-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="Subject name"
                  required
                  className="terminal-input text-xs border border-terminal-border p-2"
                />
                <input
                  type="text"
                  value={subjCode}
                  onChange={(e) => setSubjCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. NET201)"
                  required
                  className="terminal-input text-xs border border-terminal-border p-2"
                />
              </div>
              <TerminalButton type="submit" size="sm" variant="secondary">ADD SUBJECT</TerminalButton>
            </form>
          )}
          {subjects.length === 0 ? (
            <div className="text-terminal-text-dim text-xs">No active subjects.</div>
          ) : (
            <div className="space-y-2">
              {subjects.map((sub) => (
                <div key={sub._id} className="border border-terminal-border p-2.5 flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="text-terminal-secondary font-bold mr-2">[{sub.code}]</span>
                    <span className="text-terminal-primary">{sub.name}</span>
                  </div>
                  {isAdmin && (
                    <TerminalButton
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await subjectAPI.archive(sub._id);
                        await loadAll();
                      }}
                    >
                      ARCHIVE
                    </TerminalButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </TerminalWindow>
      </div>

      {/* Members & Invitations (Admin only) */}
      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <TerminalWindow title="INVITATIONS">
            <form onSubmit={handleCreateInvitation} className="space-y-2 mb-4 pb-4 border-b border-terminal-border">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="invitee@email.com"
                  required
                  className="terminal-input text-xs border border-terminal-border p-2 sm:col-span-2"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="bg-terminal-bg text-terminal-primary text-xs border border-terminal-border p-2"
                >
                  <option value="teacher">teacher</option>
                  <option value="student">student</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <TerminalButton type="submit" size="sm">CREATE INVITE TOKEN</TerminalButton>
            </form>
            {invitations.length === 0 ? (
              <div className="text-terminal-text-dim text-xs">No invitations issued.</div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {invitations.map((inv) => (
                  <div key={inv._id} className="border border-terminal-border p-2 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="text-terminal-primary">{inv.email}</div>
                      <div className="text-terminal-text-dim text-[10px]">
                        Role: {inv.role} • Status: {inv.status}
                      </div>
                    </div>
                    {inv.status === 'pending' && (
                      <TerminalButton
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          await institutionAPI.revokeInvitation(institutionId, inv._id);
                          await loadAll();
                        }}
                      >
                        REVOKE
                      </TerminalButton>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TerminalWindow>

          <TerminalWindow title="MEMBERS">
            {members.length === 0 ? (
              <div className="text-terminal-text-dim text-xs">No members found.</div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {members.map((m) => (
                  <div key={m._id} className="border border-terminal-border p-2 text-xs flex items-center justify-between gap-2">
                    <div>
                      <div className="text-terminal-primary">{m.user?.username || 'Unknown'}</div>
                      <div className="text-terminal-text-dim text-[10px]">
                        {m.user?.email} • {m.role} • {m.status}
                      </div>
                    </div>
                    {m.status === 'active' && (
                      <TerminalButton
                        variant="ghost"
                        size="sm"
                        onClick={async () => {
                          try {
                            await institutionAPI.removeMember(institutionId, m._id);
                            await loadAll();
                          } catch (err) {
                            setError(err.message);
                          }
                        }}
                      >
                        SUSPEND
                      </TerminalButton>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TerminalWindow>
        </div>
      )}
    </div>
  );
}
