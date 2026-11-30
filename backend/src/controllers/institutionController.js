const mongoose = require('mongoose');
const Institution = require('../models/Institution');
const InstitutionMembership = require('../models/InstitutionMembership');
const InstitutionInvitation = require('../models/InstitutionInvitation');
const User = require('../models/User');

function slugifyName(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// @desc    Create a new institution (creator becomes active admin)
// @route   POST /api/institutions
exports.createInstitution = async (req, res) => {
  let createdInstitution = null;
  try {
    const { name, slug, description, logo } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Institution name must be between 2 and 100 characters.',
      });
    }

    const cleanSlug = slug ? String(slug).toLowerCase().trim() : slugifyName(name);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug) || cleanSlug.length < 2 || cleanSlug.length > 60) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Slug must be 2–60 characters of lowercase letters, numbers, and hyphens.',
      });
    }

    const existingSlug = await Institution.exists({ slug: cleanSlug });
    if (existingSlug) {
      return res.status(400).json({
        success: false,
        error: '[ERR] An institution with this slug already exists.',
      });
    }

    createdInstitution = await Institution.create({
      name: name.trim(),
      slug: cleanSlug,
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      logo: typeof logo === 'string' ? logo.trim().slice(0, 300) : '',
      owner: req.user._id,
    });

    const membership = await InstitutionMembership.create({
      institution: createdInstitution._id,
      user: req.user._id,
      role: 'admin',
      status: 'active',
    });

    res.status(201).json({
      success: true,
      message: '[OK] Institution created.',
      data: {
        institution: createdInstitution,
        membership,
      },
    });
  } catch (error) {
    // Rollback institution if membership creation failed
    if (createdInstitution && createdInstitution._id) {
      await Institution.deleteOne({ _id: createdInstitution._id }).catch(() => {});
    }
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Institution slug already exists.',
      });
    }
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    List institutions where user has active membership
// @route   GET /api/institutions
exports.getMyInstitutions = async (req, res) => {
  try {
    const memberships = await InstitutionMembership.find({
      user: req.user._id,
      status: 'active',
    })
      .populate('institution')
      .sort({ createdAt: -1 })
      .lean();

    const data = memberships
      .filter((m) => m.institution && m.institution.status === 'active')
      .map((m) => ({
        ...m.institution,
        myRole: m.role,
        membershipId: m._id,
        joinedAt: m.joinedAt,
      }));

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Get single institution details
// @route   GET /api/institutions/:institutionId
exports.getInstitution = async (req, res) => {
  res.json({
    success: true,
    data: {
      ...req.institution.toObject(),
      myRole: req.membership.role,
    },
  });
};

// @desc    Update institution details (admin only)
// @route   PATCH /api/institutions/:institutionId
exports.updateInstitution = async (req, res) => {
  try {
    const { name, description, logo } = req.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          error: '[ERR] Institution name must be between 2 and 100 characters.',
        });
      }
      req.institution.name = name.trim();
    }

    if (description !== undefined) {
      req.institution.description = typeof description === 'string' ? description.trim().slice(0, 500) : '';
    }

    if (logo !== undefined) {
      req.institution.logo = typeof logo === 'string' ? logo.trim().slice(0, 300) : '';
    }

    await req.institution.save();
    res.json({ success: true, data: req.institution });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    List institution members (admin only)
// @route   GET /api/institutions/:institutionId/members
exports.getMembers = async (req, res) => {
  try {
    const members = await InstitutionMembership.find({ institution: req.institution._id })
      .populate('user', 'username email')
      .sort({ role: 1, createdAt: -1 })
      .lean();

    res.json({ success: true, data: members });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Update member role/status with concurrent-safe last-active-admin protection
// @route   PATCH /api/institutions/:institutionId/members/:memberId
exports.updateMember = async (req, res) => {
  try {
    const { memberId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid member ID.' });
    }

    const { role, status } = req.body;
    const validRoles = ['admin', 'teacher', 'student'];
    const validStatuses = ['active', 'pending', 'suspended'];

    if (role !== undefined && !validRoles.includes(role)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid role.' });
    }
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid status.' });
    }

    const target = await InstitutionMembership.findOne({
      _id: memberId,
      institution: req.institution._id,
    });

    if (!target) {
      return res.status(404).json({ success: false, error: '[ERR] Member not found.' });
    }

    // Prevent demoting or modifying the institution owner's admin role
    if (target.user.toString() === req.institution.owner.toString()) {
      const nextRole = role !== undefined ? role : target.role;
      const nextStatus = status !== undefined ? status : target.status;
      if (nextRole !== 'admin' || nextStatus !== 'active') {
        return res.status(400).json({
          success: false,
          error: '[ERR] Cannot demote or suspend the institution owner. Transfer ownership first.',
        });
      }
    }

    const prevRole = target.role;
    const prevStatus = target.status;
    const wasActiveAdmin = prevRole === 'admin' && prevStatus === 'active';
    const nextRole = role !== undefined ? role : prevRole;
    const nextStatus = status !== undefined ? status : prevStatus;
    const willBeActiveAdmin = nextRole === 'admin' && nextStatus === 'active';

    if (wasActiveAdmin && !willBeActiveAdmin) {
      const adminCount = await InstitutionMembership.countDocuments({
        institution: req.institution._id,
        role: 'admin',
        status: 'active',
      });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          error: '[ERR] Cannot demote or suspend the last active institution admin.',
        });
      }
    }

    const updated = await InstitutionMembership.findOneAndUpdate(
      { _id: target._id, institution: req.institution._id, role: prevRole, status: prevStatus },
      { $set: { role: nextRole, status: nextStatus } },
      { new: true }
    ).populate('user', 'username email');

    if (!updated) {
      return res.status(409).json({
        success: false,
        error: '[ERR] Member was modified concurrently. Please retry.',
      });
    }

    // Post-update invariant check against concurrent demotions
    if (wasActiveAdmin && !willBeActiveAdmin) {
      const remainingAdmins = await InstitutionMembership.countDocuments({
        institution: req.institution._id,
        role: 'admin',
        status: 'active',
      });
      if (remainingAdmins === 0) {
        await InstitutionMembership.updateOne(
          { _id: target._id },
          { $set: { role: prevRole, status: prevStatus } }
        );
        return res.status(409).json({
          success: false,
          error: '[ERR] Concurrent update prevented: institution must retain at least one active admin.',
        });
      }
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Suspend/remove member with concurrent-safe last-active-admin protection
// @route   DELETE /api/institutions/:institutionId/members/:memberId
exports.removeMember = async (req, res) => {
  try {
    const { memberId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid member ID.' });
    }

    const target = await InstitutionMembership.findOne({
      _id: memberId,
      institution: req.institution._id,
    });

    if (!target) {
      return res.status(404).json({ success: false, error: '[ERR] Member not found.' });
    }

    // Prevent removing the institution owner
    if (target.user.toString() === req.institution.owner.toString()) {
      return res.status(400).json({
        success: false,
        error: '[ERR] Cannot remove the institution owner. Transfer ownership first.',
      });
    }

    const prevStatus = target.status;
    const wasActiveAdmin = target.role === 'admin' && prevStatus === 'active';

    if (wasActiveAdmin) {
      const adminCount = await InstitutionMembership.countDocuments({
        institution: req.institution._id,
        role: 'admin',
        status: 'active',
      });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          error: '[ERR] Cannot remove the last active institution admin.',
        });
      }
    }

    const updated = await InstitutionMembership.findOneAndUpdate(
      { _id: target._id, institution: req.institution._id, status: prevStatus },
      { $set: { status: 'suspended' } },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({
        success: false,
        error: '[ERR] Member state changed concurrently. Please retry.',
      });
    }

    if (wasActiveAdmin) {
      const remainingAdmins = await InstitutionMembership.countDocuments({
        institution: req.institution._id,
        role: 'admin',
        status: 'active',
      });
      if (remainingAdmins === 0) {
        await InstitutionMembership.updateOne({ _id: target._id }, { $set: { status: prevStatus } });
        return res.status(409).json({
          success: false,
          error: '[ERR] Concurrent update prevented: institution must retain at least one active admin.',
        });
      }
    }

    res.json({ success: true, message: '[OK] Member suspended.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Create an expiring single-use invitation (token returned for manual sharing; email delivery not configured)
// @route   POST /api/institutions/:institutionId/invitations
exports.createInvitation = async (req, res) => {
  try {
    const { email, role, expiresInHours = 72 } = req.body;
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: '[ERR] Valid email is required.' });
    }

    if (!['admin', 'teacher', 'student'].includes(role)) {
      return res.status(400).json({ success: false, error: '[ERR] Role must be admin, teacher, or student.' });
    }

    const hours = Math.min(168, Math.max(1, Number(expiresInHours) || 72));
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

    // Revoke any previous pending invitations for same email in this institution
    await InstitutionInvitation.updateMany(
      { institution: req.institution._id, email: cleanEmail, status: 'pending' },
      { $set: { status: 'revoked' } }
    );

    const { rawToken, tokenHash } = InstitutionInvitation.generateInvitationToken();

    const invitation = await InstitutionInvitation.create({
      institution: req.institution._id,
      email: cleanEmail,
      role,
      tokenHash,
      invitedBy: req.user._id,
      expiresAt,
    });

    res.status(201).json({
      success: true,
      message: '[OK] Invitation created. Share the token manually (email delivery is not configured).',
      data: {
        id: invitation._id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        inviteToken: rawToken,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    List invitations for institution (admin only)
// @route   GET /api/institutions/:institutionId/invitations
exports.getInvitations = async (req, res) => {
  try {
    const invitations = await InstitutionInvitation.find({ institution: req.institution._id })
      .populate('invitedBy', 'username')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: invitations });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Revoke a pending invitation (admin only)
// @route   DELETE /api/institutions/:institutionId/invitations/:invitationId
exports.revokeInvitation = async (req, res) => {
  try {
    const { invitationId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(invitationId)) {
      return res.status(400).json({ success: false, error: '[ERR] Invalid invitation ID.' });
    }

    const updated = await InstitutionInvitation.findOneAndUpdate(
      { _id: invitationId, institution: req.institution._id, status: 'pending' },
      { $set: { status: 'revoked' } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, error: '[ERR] Pending invitation not found.' });
    }

    res.json({ success: true, message: '[OK] Invitation revoked.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};

// @desc    Accept an invitation using single-use token (requires matching authenticated user email)
// @route   POST /api/institutions/invitations/accept
exports.acceptInvitation = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token || typeof token !== 'string' || token.trim().length < 16) {
      return res.status(400).json({ success: false, error: '[ERR] Valid invitation token is required.' });
    }

    const tokenHash = InstitutionInvitation.hashToken(token.trim());
    const invitation = await InstitutionInvitation.findOne({ tokenHash }).select('+tokenHash');

    if (!invitation) {
      return res.status(404).json({ success: false, error: '[ERR] Invitation not found.' });
    }

    if (invitation.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: `[ERR] Invitation is already ${invitation.status}.`,
      });
    }

    if (new Date(invitation.expiresAt).getTime() <= Date.now()) {
      invitation.status = 'expired';
      await invitation.save();
      return res.status(400).json({ success: false, error: '[ERR] Invitation has expired.' });
    }

    // Safe account matching: authenticated user's email must match invitee email
    if (req.user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: '[ERR] This invitation was issued for a different email address.',
      });
    }

    // Guard against silently downgrading a higher-privileged membership.
    // If the user already has an active membership with a higher role, reject.
    const ROLE_RANK = { admin: 3, teacher: 2, student: 1 };
    const existingMembership = await InstitutionMembership.findOne({
      institution: invitation.institution,
      user: req.user._id,
      status: 'active',
    });
    if (existingMembership && (ROLE_RANK[existingMembership.role] || 0) > (ROLE_RANK[invitation.role] || 0)) {
      return res.status(400).json({
        success: false,
        error: `[ERR] You already have an active ${existingMembership.role} membership in this institution. A ${invitation.role} invitation cannot downgrade your existing role.`,
      });
    }

    // Accept invitation and upsert membership atomically via MongoDB transaction when supported,
    // with compensating rollback on standalone MongoDB instances that do not support transactions.
    const session = await mongoose.startSession();
    let accepted = null;
    let membership = null;

    try {
      await session.withTransaction(async () => {
        accepted = await InstitutionInvitation.findOneAndUpdate(
          { _id: invitation._id, status: 'pending' },
          {
            $set: {
              status: 'accepted',
              acceptedBy: req.user._id,
              acceptedAt: new Date(),
            },
          },
          { new: true, session }
        );

        if (!accepted) {
          const conflictErr = new Error('[ERR] Invitation has already been used.');
          conflictErr.statusCode = 409;
          throw conflictErr;
        }

        membership = await InstitutionMembership.findOneAndUpdate(
          { institution: invitation.institution, user: req.user._id },
          {
            $set: {
              role: invitation.role,
              status: 'active',
              invitedBy: invitation.invitedBy,
              joinedAt: new Date(),
            },
          },
          { upsert: true, new: true, session }
        );
      });
    } catch (txError) {
      const isUnsupportedTx =
        txError?.code === 20 ||
        /Transaction numbers are only allowed on a replica set/i.test(txError?.message || '');

      if (!isUnsupportedTx) {
        if (txError.statusCode === 409) {
          return res.status(409).json({ success: false, error: txError.message });
        }
        throw txError;
      }

      accepted = await InstitutionInvitation.findOneAndUpdate(
        { _id: invitation._id, status: 'pending' },
        {
          $set: {
            status: 'accepted',
            acceptedBy: req.user._id,
            acceptedAt: new Date(),
          },
        },
        { new: true }
      );

      if (!accepted) {
        return res.status(409).json({
          success: false,
          error: '[ERR] Invitation has already been used.',
        });
      }

      try {
        membership = await InstitutionMembership.findOneAndUpdate(
          { institution: invitation.institution, user: req.user._id },
          {
            $set: {
              role: invitation.role,
              status: 'active',
              invitedBy: invitation.invitedBy,
              joinedAt: new Date(),
            },
          },
          { upsert: true, new: true }
        );
      } catch (membershipErr) {
        // Compensating rollback so invitation is never consumed without membership persistence
        await InstitutionInvitation.updateOne(
          { _id: invitation._id, status: 'accepted', acceptedBy: req.user._id },
          { $set: { status: 'pending', acceptedBy: null, acceptedAt: null } }
        ).catch(() => {});
        throw membershipErr;
      }
    } finally {
      await session.endSession();
    }

    res.json({
      success: true,
      message: '[OK] Invitation accepted.',
      data: {
        institutionId: invitation.institution,
        membership,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: `[ERR] ${error.message}` });
  }
};
