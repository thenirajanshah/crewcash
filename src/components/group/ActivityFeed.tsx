import React from 'react';
import { Activity } from '../../types';
import { EmptyState } from '../common/EmptyState';
import { Clock, PlusCircle, CheckCircle, Trash2, Edit3, UserPlus, UserMinus, Sparkles } from 'lucide-react';

interface ActivityFeedProps {
  activities: Activity[];
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ activities }) => {
  if (activities.length === 0) {
    return (
      <EmptyState
        icon="🕒"
        title="No activity yet"
        description="Expenses, settlements and member updates will appear here in chronological order."
      />
    );
  }

  const formatActivityTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // comment added 

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'EXPENSE_ADDED':
        return <PlusCircle className="h-4 w-4 text-emerald-500" />;
      case 'EXPENSE_UPDATED':
        return <Edit3 className="h-4 w-4 text-blue-500" />;
      case 'EXPENSE_DELETED':
        return <Trash2 className="h-4 w-4 text-rose-500" />;
      case 'SETTLEMENT_RECORDED':
        return <CheckCircle className="h-4 w-4 text-indigo-500" />;
      case 'MEMBER_ADDED':
        return <UserPlus className="h-4 w-4 text-purple-500" />;
      case 'MEMBER_REMOVED':
        return <UserMinus className="h-4 w-4 text-amber-500" />;
      default:
        return <Sparkles className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Clock className="h-3.5 w-3.5" />
        <span>Recent Activity Timeline</span>
      </div>

      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
        {activities.map((act) => (
          <div key={act.id} className="relative group">
            {/* Timeline node */}
            <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 flex items-center justify-center">
              {getActivityIcon(act.type)}
            </div>

            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {act.title}
                </span>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {formatActivityTime(act.timestamp)}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {act.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
