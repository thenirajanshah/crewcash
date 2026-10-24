import { Group, Expense, Settlement, Activity } from '../../types';

export const DEMO_USER_ID = 'mem_rahul';

export const DEMO_GROUPS: Group[] = [
  {
    id: 'grp_goa_trip',
    name: 'Goa Trip 🏖️',
    description: 'Beach holiday & water sports in North Goa',
    currency: 'INR',
    inviteCode: 'goa-trip',
    members: [
      { id: 'mem_rahul', name: 'Rahul (You)', email: 'rahul@crewcash.app', upiId: 'rahul@okaxis', avatarColor: 'bg-indigo-500' },
      { id: 'mem_priya', name: 'Priya Patel', email: 'priya@example.com', upiId: 'priya.patel@okhdfcbank', avatarColor: 'bg-rose-500' },
      { id: 'mem_amit', name: 'Amit Kumar', email: 'amit@example.com', upiId: 'amit.kumar@paytm', avatarColor: 'bg-emerald-500' },
      { id: 'mem_sneha', name: 'Sneha Reddy', email: 'sneha@example.com', upiId: 'sneha.reddy@icici', avatarColor: 'bg-amber-500' },
    ],
    createdAt: '2026-10-18T10:00:00.000Z',
    updatedAt: '2026-10-23T08:30:00.000Z',
  },
  {
    id: 'grp_flat_402',
    name: 'Flat 402 Roomies 🏠',
    description: 'Monthly apartment shared utilities & groceries',
    currency: 'INR',
    inviteCode: 'flat-402',
    members: [
      { id: 'mem_rahul', name: 'Rahul (You)', email: 'rahul@crewcash.app', upiId: 'rahul@okaxis', avatarColor: 'bg-indigo-500' },
      { id: 'mem_rohan', name: 'Rohan Mehta', email: 'rohan@example.com', upiId: 'rohan@oksbi', avatarColor: 'bg-blue-500' },
      { id: 'mem_vikram', name: 'Vikram Singh', email: 'vikram@example.com', upiId: 'vikram.singh@ybl', avatarColor: 'bg-purple-500' },
    ],
    createdAt: '2026-09-01T09:00:00.000Z',
    updatedAt: '2026-10-22T14:00:00.000Z',
  },
];

export const DEMO_EXPENSES: Expense[] = [
  // Goa Trip Expenses
  {
    id: 'exp_goa_villa',
    groupId: 'grp_goa_trip',
    title: 'Candolim Villa (3 Nights)',
    amountInSubunits: 1600000, // ₹16,000.00
    currency: 'INR',
    date: '2026-10-19',
    category: 'stay',
    payers: [{ memberId: 'mem_rahul', amountInSubunits: 1600000 }],
    splitType: 'EQUAL',
    participants: [
      { memberId: 'mem_rahul', amountInSubunits: 400000 },
      { memberId: 'mem_priya', amountInSubunits: 400000 },
      { memberId: 'mem_amit', amountInSubunits: 400000 },
      { memberId: 'mem_sneha', amountInSubunits: 400000 },
    ],
    notes: 'Airbnb booked near Candolim beach',
    createdAt: '2026-10-19T11:00:00.000Z',
    updatedAt: '2026-10-19T11:00:00.000Z',
  },
  {
    id: 'exp_goa_dinner',
    groupId: 'grp_goa_trip',
    title: 'Beach Shack Seafood & Drinks',
    amountInSubunits: 480000, // ₹4,800.00
    currency: 'INR',
    date: '2026-10-20',
    category: 'food',
    payers: [{ memberId: 'mem_priya', amountInSubunits: 480000 }],
    splitType: 'PERCENTAGE',
    participants: [
      { memberId: 'mem_rahul', amountInSubunits: 144000, rawValue: 30 },
      { memberId: 'mem_priya', amountInSubunits: 144000, rawValue: 30 },
      { memberId: 'mem_amit', amountInSubunits: 96000, rawValue: 20 },
      { memberId: 'mem_sneha', amountInSubunits: 96000, rawValue: 20 },
    ],
    notes: 'Dinner at Curlies Anjuna',
    createdAt: '2026-10-20T21:30:00.000Z',
    updatedAt: '2026-10-20T21:30:00.000Z',
  },
  {
    id: 'exp_goa_scuba',
    groupId: 'grp_goa_trip',
    title: 'Water Sports Combo (Scuba & Jetski)',
    amountInSubunits: 750000, // ₹7,500.00
    currency: 'INR',
    date: '2026-10-21',
    category: 'entertainment',
    payers: [{ memberId: 'mem_rahul', amountInSubunits: 750000 }],
    splitType: 'SHARES',
    participants: [
      { memberId: 'mem_rahul', amountInSubunits: 300000, rawValue: 2 },
      { memberId: 'mem_amit', amountInSubunits: 300000, rawValue: 2 },
      { memberId: 'mem_sneha', amountInSubunits: 150000, rawValue: 1 },
    ],
    notes: 'Priya skipped scuba due to cold',
    createdAt: '2026-10-21T16:00:00.000Z',
    updatedAt: '2026-10-21T16:00:00.000Z',
  },
  {
    id: 'exp_goa_car',
    groupId: 'grp_goa_trip',
    title: 'Airport Thar Rental & Fuel',
    amountInSubunits: 420000, // ₹4,200.00
    currency: 'INR',
    date: '2026-10-22',
    category: 'travel',
    payers: [{ memberId: 'mem_amit', amountInSubunits: 420000 }],
    splitType: 'EXACT',
    participants: [
      { memberId: 'mem_rahul', amountInSubunits: 105000, rawValue: 1050 },
      { memberId: 'mem_priya', amountInSubunits: 105000, rawValue: 1050 },
      { memberId: 'mem_amit', amountInSubunits: 105000, rawValue: 1050 },
      { memberId: 'mem_sneha', amountInSubunits: 105000, rawValue: 1050 },
    ],
    notes: 'Mopa airport pickup & drop',
    createdAt: '2026-10-22T18:00:00.000Z',
    updatedAt: '2026-10-22T18:00:00.000Z',
  },
  // Flat 402 Expenses
  {
    id: 'exp_flat_wifi',
    groupId: 'grp_flat_402',
    title: 'Airtel Xstream Fiber (Quarterly)',
    amountInSubunits: 318600, // ₹3,186.00
    currency: 'INR',
    date: '2026-10-05',
    category: 'utilities',
    payers: [{ memberId: 'mem_rohan', amountInSubunits: 318600 }],
    splitType: 'EQUAL',
    participants: [
      { memberId: 'mem_rahul', amountInSubunits: 106200 },
      { memberId: 'mem_rohan', amountInSubunits: 106200 },
      { memberId: 'mem_vikram', amountInSubunits: 106200 },
    ],
    notes: '300 Mbps unlimited plan',
    createdAt: '2026-10-05T10:00:00.000Z',
    updatedAt: '2026-10-05T10:00:00.000Z',
  },
  {
    id: 'exp_flat_cook',
    groupId: 'grp_flat_402',
    title: 'Cook & Housekeeping Salary',
    amountInSubunits: 600000, // ₹6,000.00
    currency: 'INR',
    date: '2026-10-10',
    category: 'general',
    payers: [{ memberId: 'mem_rahul', amountInSubunits: 600000 }],
    splitType: 'EQUAL',
    participants: [
      { memberId: 'mem_rahul', amountInSubunits: 200000 },
      { memberId: 'mem_rohan', amountInSubunits: 200000 },
      { memberId: 'mem_vikram', amountInSubunits: 200000 },
    ],
    createdAt: '2026-10-10T09:00:00.000Z',
    updatedAt: '2026-10-10T09:00:00.000Z',
  },
];

export const DEMO_SETTLEMENTS: Settlement[] = [
  {
    id: 'set_1',
    groupId: 'grp_goa_trip',
    fromMemberId: 'mem_amit',
    toMemberId: 'mem_rahul',
    amountInSubunits: 200000, // ₹2,000.00
    currency: 'INR',
    date: '2026-10-23',
    notes: 'Part payment via GPay',
    createdAt: '2026-10-23T08:30:00.000Z',
  },
];

export const DEMO_ACTIVITIES: Activity[] = [
  {
    id: 'act_1',
    groupId: 'grp_goa_trip',
    type: 'GROUP_CREATED',
    title: 'Group Created',
    description: 'Rahul created the group "Goa Trip 🏖️"',
    timestamp: '2026-10-18T10:00:00.000Z',
  },
  {
    id: 'act_2',
    groupId: 'grp_goa_trip',
    type: 'EXPENSE_ADDED',
    title: 'Expense Added',
    description: 'Rahul added "Candolim Villa (3 Nights)" for ₹16,000.00',
    timestamp: '2026-10-19T11:00:00.000Z',
  },
  {
    id: 'act_3',
    groupId: 'grp_goa_trip',
    type: 'EXPENSE_ADDED',
    title: 'Expense Added',
    description: 'Priya added "Beach Shack Seafood & Drinks" for ₹4,800.00 (Split by %)',
    timestamp: '2026-10-20T21:30:00.000Z',
  },
  {
    id: 'act_4',
    groupId: 'grp_goa_trip',
    type: 'EXPENSE_ADDED',
    title: 'Expense Added',
    description: 'Rahul added "Water Sports Combo" for ₹7,500.00 (Split by shares)',
    timestamp: '2026-10-21T16:00:00.000Z',
  },
  {
    id: 'act_5',
    groupId: 'grp_goa_trip',
    type: 'EXPENSE_ADDED',
    title: 'Expense Added',
    description: 'Amit added "Airport Thar Rental & Fuel" for ₹4,200.00 (Exact split)',
    timestamp: '2026-10-22T18:00:00.000Z',
  },
  {
    id: 'act_6',
    groupId: 'grp_goa_trip',
    type: 'SETTLEMENT_RECORDED',
    title: 'Payment Recorded',
    description: 'Amit paid ₹2,000.00 to Rahul',
    timestamp: '2026-10-23T08:30:00.000Z',
  },
];
