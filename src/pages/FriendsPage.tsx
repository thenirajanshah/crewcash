import React from 'react';
import { useApp } from '../context/AppContext';
import { FriendsDashboard } from '../components/friends/FriendsDashboard';
import { Users } from 'lucide-react';

export const FriendsPage: React.FC = () => {
  const { groups, expenses, settlements, currentUserId } = useApp();

  return (
    <div className="space-y-6 pb-20">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <Users className="h-7 w-7 text-indigo-500" />
          Friends Balance Overview
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Aggregated net balances with every friend across all your shared groups and trips.
        </p>
      </div>

      <FriendsDashboard
        groups={groups}
        expenses={expenses}
        settlements={settlements}
        currentUserId={currentUserId}
      />
    </div>
  );
};
