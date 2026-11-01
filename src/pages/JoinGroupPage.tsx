import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { storage } from '../services/storage';
import { GroupInvitePreview } from '../types';
import { Button } from '../components/common/Button';
import { Users, ArrowRight, CheckCircle2, AlertCircle, LogIn, Sparkles } from 'lucide-react';

export const JoinGroupPage: React.FC = () => {
  const { inviteCode } = useParams<{ inviteCode: string }>();
  const navigate = useNavigate();
  const {
    joinGroupViaInvite,
    authUser,
    isSupabase,
    openAuthModal,
    loginWithGoogle,
    currentUserId,
  } = useApp();

  const [group, setGroup] = useState<GroupInvitePreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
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

        // Uses SECURITY DEFINER function get_group_by_invite_code granted to anon & authenticated
        const preview = await storage.getGroupInvitePreview(inviteCode);
        if (preview) {
          setGroup(preview);

          // If visitor is logged in, check if already a member of this group
          if (authUser) {
            const fullGroup = await storage.getGroup(preview.id);
            if (fullGroup) {
              const isMember = fullGroup.members.some(
                (m) =>
                  m.id === currentUserId ||
                  (m.userId && m.userId === authUser.id)
              );
              if (isMember) {
                navigate(`/groups/${preview.id}`, { replace: true });
              }
            }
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

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      setError(null);
      await loginWithGoogle(window.location.href);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google sign in failed');
      setIsGoogleLoading(false);
    }
  };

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
        <p className="text-xs text-slate-500">Loading group preview...</p>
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
        {/* Banner with Group Details */}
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
            <span>{group.memberCount} {group.memberCount === 1 ? 'member' : 'members'} in this group</span>
          </div>
        </div>

        {/* Action Body */}
        <div className="p-6">
          {isSupabase && !authUser ? (
            <div className="space-y-4 text-center py-2">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign in or create an account to join <strong>{group.name}</strong>, track shared expenses, and settle balances seamlessly.
              </p>

              <div className="flex flex-col gap-2.5 pt-2">
                {/* Continue with Google */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleLoading}
                  className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-750 transition-all duration-150 shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 active:scale-[0.99]"
                >
                  {isGoogleLoading ? (
                    <svg className="animate-spin h-4 w-4 text-slate-500" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>

                {/* Divider */}
                <div className="relative flex items-center justify-center my-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative px-3 bg-white dark:bg-slate-900 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    or with email
                  </div>
                </div>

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
