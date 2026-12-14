import type { WalkthroughStep } from './swapbotTypes.ts';

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 'step-member',
    stepNumber: 1,
    title: 'Select a Demo Member',
    description:
      'Switch among all 6 fictional members using this dropdown. Everyone acts as both learner and mentor inside one shared isolated workspace.',
    targetSelector: '[data-testid="member-switcher-select"]',
    fallbackSelector: '[data-testid="roll-no-badge"]',
    tab: 'dashboard'
  },
  {
    id: 'step-marketplace-nav',
    stepNumber: 2,
    title: 'Explore the Marketplace',
    description:
      'Head into the Skill Marketplace to browse all 18 peer skill offers priced between 1 and 5 time credits.',
    targetSelector: '[data-testid="marketplace-heading"]',
    fallbackSelector: '[data-testid="nav-marketplace"]',
    tab: 'marketplace'
  },
  {
    id: 'step-search-filter',
    stepNumber: 3,
    title: 'Search and Filter Skills',
    description:
      'Combine search by skill or mentor with Category, Level, Credit/Rating sort, and Open-slots filters simultaneously.',
    targetSelector: '[data-testid="marketplace-toolbar"]',
    tab: 'marketplace'
  },
  {
    id: 'step-select-session',
    stepNumber: 4,
    title: 'Select an Available Session',
    description:
      'Each card reflects live eligibility: Available, Your Offer (self-booking blocked), Fully Booked, or Insufficient Credits.',
    targetSelector: '[data-testid="marketplace-offers-grid"]',
    fallbackSelector: '[data-testid="marketplace-toolbar"]',
    tab: 'marketplace'
  },
  {
    id: 'step-credit-cost',
    stepNumber: 5,
    title: 'Understand Credit Cost',
    description:
      'Session costs range from 1 to 5 time credits based on 30 or 60 minute mentoring duration. Check your spendable credits in the top bar before booking.',
    targetSelector: '[data-testid="offer-cost-badge"]',
    fallbackSelector: '[data-testid="header-credit-pill"]',
    tab: 'marketplace'
  },
  {
    id: 'step-confirm-booking',
    stepNumber: 6,
    title: 'Confirm a Booking',
    description:
      'Clicking Book Session opens checkout where you pick a date & open slot. You stay in control—credits only move to escrow when you click Confirm.',
    targetSelector: '[data-testid="offer-book-btn"]',
    fallbackSelector: '[data-testid="marketplace-offers-grid"]',
    fallbackNote: 'Try clearing filters or selecting Sana Kapoor (10 cr) if all visible cards are locked.',
    tab: 'marketplace'
  },
  {
    id: 'step-inspect-wallet',
    stepNumber: 7,
    title: 'Inspect the Wallet',
    description:
      'Your wallet computes balance as 10 + sum(ledger entries). CreditGuard verifies Wallets + Held Escrow + Cancellation Reserve = 60.',
    targetSelector: '[data-testid="wallet-balance-card"]',
    fallbackSelector: '[data-testid="wallet-heading"]',
    tab: 'wallet'
  },
  {
    id: 'step-my-sessions',
    stepNumber: 8,
    title: 'View My Sessions',
    description:
      'Switch between Timeline List and 7-day Smart Calendar to see your upcoming and past learning/teaching commitments.',
    targetSelector: '[data-testid="sessions-heading"]',
    tab: 'sessions'
  },
  {
    id: 'step-cancel-refund',
    stepNumber: 9,
    title: 'Cancellation & 2-Hour Refund',
    description:
      'Cancelling >=2 hours before start gives a 100% refund. Cancelling inside 2 hours refunds Math.floor(cost / 2) and retains the remainder in Reserve.',
    targetSelector: '[data-testid="sessions-refund-info"]',
    fallbackSelector: '[data-testid="sessions-list-container"]',
    fallbackNote: 'Switch to Maya Lin or Arjun Mehta to view active BOOKED learner sessions with live refund timers.',
    tab: 'sessions'
  },
  {
    id: 'step-mentor-desk',
    stepNumber: 10,
    title: 'Switch to Mentor Desk',
    description:
      'Every member can publish offers here with valid future slots, inspect incoming learner bookings, and pause/activate offers.',
    targetSelector: '[data-testid="mentor-studio-header"]',
    tab: 'mentor'
  },
  {
    id: 'step-complete-earn',
    stepNumber: 11,
    title: 'Completion & Earning',
    description:
      'Only the mentor can click Complete after real start time passes—transferring held escrow into the mentor wallet cleanly.',
    targetSelector: '[data-testid="mentor-incoming-section"]',
    fallbackNote: 'Tip: Select Devon Brooks to test immediate completion on "booking-started-recently".',
    tab: 'mentor'
  },
  {
    id: 'step-session-ratings',
    stepNumber: 12,
    title: 'Session Ratings & Leaderboard',
    description:
      'Once COMPLETED, the learner can submit one 1–5 star review in My Sessions, updating offer ratings and mentor rankings dynamically.',
    targetSelector: '[data-testid="mentor-leaderboard"]',
    fallbackSelector: '[data-testid="mentor-studio-header"]',
    tab: 'mentor'
  }
];
