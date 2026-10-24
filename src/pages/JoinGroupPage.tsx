import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { storage } from '../services/storage';
import { Group } from '../types';
import { Button } from '../components/common/Button';
import { Users, ArrowRight, CheckCircle2, AlertCircle, LogIn, Sparkles } from 'lucide-react';

export const JoinGroupPage: React.FC = () => {
  const { inviteCode } = useParams<{ inviteCode: string }>();
  const navigate = useNavigate();
  const { joinGroupViaInvite, authUser, isSupabase, openAuthModal, currentUserId } = useApp();

  const [group, setGroup] = useState<Group | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [name, setName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authUser) {
      setName(authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || '');
    }
  }, [authUser]);

  useEffect(() => {
    async function loadGroupPreview() {
      if (!inviteCode) return;
      try {
        setIsLoading(true);
        setError(null);
        const preview = await storage.getGroupByInviteCode(inviteCode);
        if (preview) {
          setGroup(preview);
          // If already member, give notice
          const isMember = preview.members.some(
            (m) =>
              m.id === currentUserId ||
              (m.userId && authUser && m.userId === authUser.id)
          );
          if (isMember) {
            navigate(`/groups/${preview.id}`, { replace: true });
          }
        } else {
          setError('This invite link is invalid or expired.');
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Could not find group');
      } finally {
        setIsLoading(false);
      }
    }

    loadGroupPreview();
  }, [inviteCode, currentUserId, authUser, navigate]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode) return;

    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }

    try {
      setIsJoining(true);
      setError(null);
      const joined = await joinGroupViaInvite(inviteCode, name.trim(), upiId.trim() || undefined);
      navigate(`/groups/${joined.id}`, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to join group');
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-3" />
        <p className="text-xs text-slate-500">Checking group invite...</p>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
        <div className="h-12 w-12 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center mb-4">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
          Invite Link Not Found
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          {error || 'This invite link might be invalid or the group was deleted.'}
        </p>
        <Link to="/">
          <Button variant="secondary" size="md">
            Go to Crewcash Home
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto my-6 sm:my-12 px-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Banner */}
        <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-6 text-white text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold mb-3">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>You&apos;ve Been Invited!</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">{group.name}</h1>
          {group.description && (
            <p className="text-xs text-indigo-100/80 mt-1 max-w-xs mx-auto">
              {group.description}
            </p>
          )}

          <div className="flex items-center justify-center gap-2 mt-4 text-xs text-indigo-100">
            <Users className="h-3.5 w-3.5" />
            <span>{group.members.length} friends currently in this group</span>
          </div>
        </div>

        {/* Action Body */}
        <div className="p-6">
          {isSupabase && !authUser ? (
            <div className="space-y-4 text-center py-2">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign in with your email to join this group, track shared expenses, and settle balances seamlessly.
              </p>

              <div className="flex flex-col gap-2.5 pt-2">
                <Button
                  onClick={() => openAuthModal('signup')}
                  className="w-full py-2.5"
                  icon={<ArrowRight className="h-4 w-4" />}
                >
                  Create Account to Join
                </Button>
                <Button
                  variant="outline"
                  onClick={() => openAuthModal('login')}
                  className="w-full py-2.5"
                  icon={<LogIn className="h-4 w-4" />}
                >
                  Sign In to Existing Account
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Your Display Name in this Group *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sam"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  UPI ID / VPA (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. sam@okaxis"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Lets friends pay you directly with one click via Google Pay, PhonePe, or Paytm.
                </p>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  isLoading={isJoining}
                  className="w-full py-2.5"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Join {group.name}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
