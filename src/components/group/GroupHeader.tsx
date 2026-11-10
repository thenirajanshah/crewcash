import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Group, Expense } from '../../types';
import { exportExpensesToCsv } from '../../utils/exportCsv';
import { createGroupInviteWhatsAppLink } from '../../utils/whatsapp';
import { WhatsAppIcon } from '../common/WhatsAppIcon';
import { useApp } from '../../context/AppContext';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  ArrowLeft,
  Download,
  Settings,
  Trash2,
  UserPlus,
  Users,
  X,
  Share2,
  Check,
} from 'lucide-react';

interface GroupHeaderProps {
  group: Group;
  expenses: Expense[];
  currentUserId: string;
  onEditGroup: () => void;
  onDeleteGroup: () => Promise<void>;
  onAddMember: () => void;
  onRemoveMember: (memberId: string) => Promise<void>;
}

export const GroupHeader: React.FC<GroupHeaderProps> = ({
  group,
  expenses,
  currentUserId,
  onEditGroup,
  onDeleteGroup,
  onAddMember,
  onRemoveMember,
}) => {
  const { showToast } = useApp();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const handleCopyInviteLink = () => {
    const inviteUrl = `${window.location.origin}/join/${group.inviteCode || group.id}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedInvite(true);
    showToast('Invite link copied to clipboard!');
    setTimeout(() => setCopiedInvite(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const inviteUrl = `${window.location.origin}/join/${group.inviteCode || group.id}`;
    const waUrl = createGroupInviteWhatsAppLink(group.name, inviteUrl);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleExportCsv = () => {
    exportExpensesToCsv(group, expenses);
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      await onDeleteGroup();
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      await onRemoveMember(memberToRemove);
    } finally {
      setMemberToRemove(null);
    }
  };

  const targetMemberName = group.members.find((m) => m.id === memberToRemove)?.name || 'Member';

  return (
    <>
      <div className="space-y-4">
        {/* Navigation & Actions Row */}
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All Groups</span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Share Invite Button */}
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyInviteLink}
              icon={
                copiedInvite ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )
              }
              title="Copy shareable invite link for friends"
            >
              {copiedInvite ? 'Link Copied!' : 'Invite Friends'}
            </Button>

            {/* Share on WhatsApp Button */}
            <button
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
              title="Share group invite link on WhatsApp"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share on WhatsApp</span>
              <span className="sm:hidden">WhatsApp</span>
            </button>

            {/* Export CSV button */}
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              icon={<Download className="h-3.5 w-3.5" />}
              title="Download group expenses as CSV"
            >
              Export CSV
            </Button>

            {/* Edit Group */}
            <button
              onClick={onEditGroup}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
              title="Edit Group"
            >
              <Settings className="h-4 w-4" />
            </button>

            {/* Delete Group */}
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Delete Group"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Title & Metadata */}
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {group.name}
            </h1>
            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200/50 dark:border-indigo-800/50">
              {group.currency}
            </span>
          </div>
          {group.description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {group.description}
            </p>
          )}
        </div>

        {/* Members Pill Bar */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <div className="flex items-center gap-1 text-xs text-slate-400 mr-1">
            <Users className="h-3.5 w-3.5" />
            <span>Members:</span>
          </div>

          {group.members.map((m) => (
            <div
              key={m.id}
              className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <div
                className={`h-4 w-4 rounded-full ${
                  m.avatarColor || 'bg-indigo-500'
                } flex items-center justify-center text-[9px] text-white font-bold`}
              >
                {m.name[0]}
              </div>
              <span>{m.name}</span>
              {m.id === currentUserId && (
                <span className="text-[10px] text-indigo-500 font-bold">(You)</span>
              )}
              {group.members.length > 2 && m.id !== currentUserId && (
                <button
                  onClick={() => setMemberToRemove(m.id)}
                  className="text-slate-400 hover:text-rose-500 p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ml-0.5"
                  title={`Remove ${m.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}

          {/* Add member button */}
          <button
            onClick={onAddMember}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-semibold border border-dashed border-indigo-300 dark:border-indigo-800 transition-colors"
          >
            <UserPlus className="h-3 w-3" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Delete Group Confirm */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Group"
        message={`Are you sure you want to delete "${group.name}"? All ${expenses.length} expenses and records in this group will be permanently removed.`}
        confirmLabel="Delete Everything"
        isLoading={isDeleting}
      />

      {/* Remove Member Confirm */}
      <ConfirmDialog
        isOpen={memberToRemove !== null}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleConfirmRemoveMember}
        title="Remove Member"
        message={`Are you sure you want to remove "${targetMemberName}" from this group?`}
        confirmLabel="Remove Member"
      />
    </>
  );
};
