'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import GlowText from '@/components/ui/GlowText';
import { institutionAPI, classroomAPI } from '@/lib/api';

export default function ClassroomsHubPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstId, setSelectedInstId] = useState('');
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Join by class code
  const [classCode, setClassCode] = useState('');
  const [joining, setJoining] = useState(false);

  // Accept invite token
  const [inviteToken, setInviteToken] = useState('');
  const [acceptingInvite, setAcceptingInvite] = useState(false);

  // Create institution
  const [instName, setInstName] = useState('');
  const [instDesc, setInstDesc] = useState('');
  const [creatingInst, setCreatingInst] = useState(false);

  const loadInstitutions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await institutionAPI.list();
      const list = res.data || [];
      setInstitutions(list);
      if (list.length > 0) {
        setSelectedInstId((prev) => prev || list[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadClassrooms = useCallback(async (instId) => {
    if (!instId) {
      setClassrooms([]);
      return;
    }
    try {
      const res = await classroomAPI.listByInstitution(instId);
      setClassrooms(res.data || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadInstitutions();
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, loadInstitutions]);

  useEffect(() => {
    if (selectedInstId) {
      loadClassrooms(selectedInstId);
    }
  }, [selectedInstId, loadClassrooms]);

  const handleJoinClassroom = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!classCode.trim() || classCode.trim().length < 4) {
      setError('Enter a valid classroom join code.');
      return;
    }
    setJoining(true);
    try {
      const res = await classroomAPI.join(classCode.trim());
      setNotice(res.message || 'Joined classroom.');
      setClassCode('');
      await loadInstitutions();
      if (res.data?.classroom?.institution) {
        setSelectedInstId(res.data.classroom.institution);
        await loadClassrooms(res.data.classroom.institution);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setJoining(false);
    }
  };

  const handleAcceptInvitation = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!inviteToken.trim() || inviteToken.trim().length < 16) {
      setError('Enter a valid invitation token.');
      return;
    }
    setAcceptingInvite(true);
    try {
      const res = await institutionAPI.acceptInvitation(inviteToken.trim());
      setNotice(res.message || 'Invitation accepted.');
      setInviteToken('');
      await loadInstitutions();
      if (res.data?.institutionId) {
        setSelectedInstId(res.data.institutionId);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAcceptingInvite(false);
    }
  };

  const handleCreateInstitution = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!instName.trim() || instName.trim().length < 2) {
      setError('Institution name must be at least 2 characters.');
      return;
    }
    setCreatingInst(true);
    try {
      const res = await institutionAPI.create({
        name: instName.trim(),
        description: instDesc.trim(),
      });
      setNotice('Institution created. You are now an active admin.');
      setInstName('');
      setInstDesc('');
      await loadInstitutions();
      if (res.data?.institution?._id) {
        setSelectedInstId(res.data.institution._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingInst(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <TerminalWindow title="CLASSROOMS // LOADING">
          <div className="text-terminal-text-mid text-xs">
            [SYS] Loading classroom directory...
          </div>
        </TerminalWindow>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <TerminalWindow title="ACCESS_REQUIRED">
          <div className="space-y-4 text-xs">
            <p className="text-terminal-text-mid">
              Sign in to view your institutions, join classrooms with a class code, or manage classes.
            </p>
            <div className="flex gap-3">
              <Link href="/login">
                <TerminalButton variant="primary">LOGIN</TerminalButton>
              </Link>
              <Link href="/register">
                <TerminalButton variant="secondary">REGISTER</TerminalButton>
              </Link>
            </div>
          </div>
        </TerminalWindow>
      </div>
    );
  }

  const activeInst = institutions.find((i) => i._id === selectedInstId);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <GlowText color="green" size="xl" tag="h1" className="font-bold">
          {'>'} CLASSROOM WORKSPACE
        </GlowText>
        <p className="text-terminal-text-dim text-xs mt-1">
          Manage institutions, assigned classes, and student enrollments.
        </p>
      </div>

      {error && (
        <div className="border border-terminal-error/40 p-3 text-terminal-error text-xs">
          [ERR] {error}
        </div>
      )}
      {notice && (
        <div className="border border-terminal-primary/40 p-3 text-terminal-primary text-xs">
          {notice}
        </div>
      )}

      {/* Quick Actions: Join Classroom, Accept Invitation, Create Institution */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TerminalWindow title="JOIN_CLASSROOM">
          <form onSubmit={handleJoinClassroom} className="space-y-3">
            <label className="text-terminal-text-mid text-xs block">
              Class Join Code:
            </label>
            <input
              type="text"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase())}
              placeholder="e.g. AB12CD34"
              className="terminal-input text-xs border border-terminal-border p-2 w-full"
            />
            <TerminalButton type="submit" disabled={joining} className="w-full" size="sm">
              {joining ? 'JOINING...' : 'JOIN CLASSROOM'}
            </TerminalButton>
          </form>
        </TerminalWindow>

        <TerminalWindow title="ACCEPT_INVITATION">
          <form onSubmit={handleAcceptInvitation} className="space-y-3">
            <label className="text-terminal-text-mid text-xs block">
              Invitation Token:
            </label>
            <input
              type="text"
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste invite token..."
              className="terminal-input text-xs border border-terminal-border p-2 w-full"
            />
            <TerminalButton type="submit" variant="secondary" disabled={acceptingInvite} className="w-full" size="sm">
              {acceptingInvite ? 'VERIFYING...' : 'ACCEPT INVITE'}
            </TerminalButton>
          </form>
        </TerminalWindow>

        <TerminalWindow title="NEW_INSTITUTION">
          <form onSubmit={handleCreateInstitution} className="space-y-2">
            <input
              type="text"
              value={instName}
              onChange={(e) => setInstName(e.target.value)}
              placeholder="Institution name"
              className="terminal-input text-xs border border-terminal-border p-2 w-full"
            />
            <input
              type="text"
              value={instDesc}
              onChange={(e) => setInstDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="terminal-input text-xs border border-terminal-border p-2 w-full"
            />
            <TerminalButton type="submit" variant="ghost" disabled={creatingInst} className="w-full" size="sm">
              {creatingInst ? 'CREATING...' : 'CREATE INSTITUTION'}
            </TerminalButton>
          </form>
        </TerminalWindow>
      </div>

      {/* Institutions & Classrooms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <TerminalWindow title="MY_INSTITUTIONS">
          {institutions.length === 0 ? (
            <div className="text-terminal-text-dim text-xs py-4">
              No institution memberships yet. Create an institution or join a classroom using a code.
            </div>
          ) : (
            <div className="space-y-2">
              {institutions.map((inst) => (
                <div
                  key={inst._id}
                  className={`border p-3 cursor-pointer transition-colors ${
                    inst._id === selectedInstId
                      ? 'border-terminal-primary bg-terminal-primary/5'
                      : 'border-terminal-border hover:border-terminal-text-mid'
                  }`}
                  onClick={() => setSelectedInstId(inst._id)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-terminal-primary text-xs font-bold">{inst.name}</span>
                    <span className="text-[10px] border border-terminal-secondary/50 text-terminal-secondary px-1.5 py-0.5 uppercase">
                      {inst.myRole}
                    </span>
                  </div>
                  {inst.myRole === 'admin' && (
                    <div className="mt-2">
                      <Link
                        href={`/institutions/${inst._id}`}
                        className="text-[11px] text-terminal-cyan hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        [MANAGE INSTITUTION →]
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TerminalWindow>

        <div className="lg:col-span-2">
          <TerminalWindow title={activeInst ? `CLASSROOMS // ${activeInst.name}` : 'CLASSROOMS'}>
            {!activeInst ? (
              <div className="text-terminal-text-dim text-xs py-4">
                Select an institution to view classrooms.
              </div>
            ) : classrooms.length === 0 ? (
              <div className="text-terminal-text-dim text-xs py-4">
                No active classrooms visible for your role ({activeInst.myRole}).
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {classrooms.map((cls) => (
                  <Link key={cls._id} href={`/classrooms/${cls._id}`}>
                    <div className="border border-terminal-border p-3 hover:border-terminal-primary transition-colors h-full">
                      <div className="text-terminal-primary text-xs font-bold">{cls.name}</div>
                      {cls.academicYear && (
                        <div className="text-terminal-text-dim text-[11px] mt-1">
                          Term: {cls.academicYear}
                        </div>
                      )}
                      {cls.description && (
                        <div className="text-terminal-text-mid text-xs mt-2 line-clamp-2">
                          {cls.description}
                        </div>
                      )}
                      <div className="text-terminal-secondary text-[10px] mt-2">
                        [OPEN CLASSROOM →]
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </TerminalWindow>
        </div>
      </div>
    </div>
  );
}
