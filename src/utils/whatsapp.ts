/**
 * WhatsApp integration helpers for Crewcash
 * Generates wa.me deep links with prefilled messages for group invitations and debt reminders.
 */

export function createWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Creates a WhatsApp share link for inviting friends to a Crewcash group.
 */
export function createGroupInviteWhatsAppLink(groupName: string, inviteUrl: string): string {
  const message = `Hey! Join our "${groupName}" group on Crewcash to track and split shared expenses:\n${inviteUrl}`;
  return createWhatsAppUrl(message);
}

/**
 * Creates a WhatsApp reminder link for a specific suggested settlement.
 */
export function createDebtReminderWhatsAppLink(params: {
  debtorName: string;
  creditorName: string;
  amountStr: string;
  groupName: string;
  upiId?: string;
}): string {
  const { debtorName, creditorName, amountStr, groupName, upiId } = params;
  const upiInfo = upiId ? ` via UPI (${upiId})` : '';
  const message = `Hi ${debtorName}, just a friendly reminder from Crewcash to settle up ${amountStr} for "${groupName}". Please pay ${creditorName}${upiInfo}. Thanks!`;
  return createWhatsAppUrl(message);
}

/**
 * Creates a WhatsApp reminder link for an individual member with a negative net balance.
 */
export function createBalanceReminderWhatsAppLink(params: {
  memberName: string;
  amountStr: string;
  groupName: string;
}): string {
  const { memberName, amountStr, groupName } = params;
  const message = `Hi ${memberName}, friendly reminder from Crewcash to settle your balance of ${amountStr} in our group "${groupName}".`;
  return createWhatsAppUrl(message);
}
