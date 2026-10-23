import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Layers, Users } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const location = useLocation();

  const isGroups = location.pathname === '/' || location.pathname.startsWith('/groups');
  const isFriends = location.pathname === '/friends';

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-6 py-2 flex items-center justify-around">
      <Link
        to="/"
        className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl text-xs font-semibold transition-colors ${
          isGroups
            ? 'text-indigo-600 dark:text-indigo-400'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <Layers className="h-5 w-5" />
        <span>Groups</span>
      </Link>

      <Link
        to="/friends"
        className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl text-xs font-semibold transition-colors ${
          isFriends
            ? 'text-indigo-600 dark:text-indigo-400'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        <Users className="h-5 w-5" />
        <span>Friends</span>
      </Link>
    </div>
  );
};
