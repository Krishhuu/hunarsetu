# HunarSetu — Design System and UX Specification

## 1. Brand
- Name: **HunarSetu**
- Hindi identity: **हुनर से हुनर तक।**
- Tagline: **Your Skills. Someone's Future.**
- Brand idea: a bridge connecting people who can teach with people who want to learn.
- Visual personality: modern, welcoming, trustworthy, Indian-inspired without relying on clichés.

## 2. Theme direction
Support both dark and light themes, with a user-accessible toggle. Persist the chosen theme locally.

### Light theme
- Warm off-white or very light neutral page background.
- White cards and surfaces.
- Dark charcoal text.
- Emerald primary accent.
- Subtle neutral borders.

### Dark theme
- Deep charcoal/near-black page background.
- Slightly lighter charcoal cards.
- Soft white text.
- Emerald primary accent.
- Subtle low-contrast borders.

### Accent
Use emerald green for primary actions, active navigation, positive wallet movements, and success states. Use restrained amber/red for warnings and errors. Maintain accessible contrast.

## 3. Typography and components
- Prefer Inter or a clean system sans-serif.
- Clear hierarchy: page title, section title, card title, supporting text.
- Consistent spacing scale and corner radius.
- Buttons have clear primary/secondary/destructive styles.
- Forms have visible labels, validation text, and disabled/loading states.
- Use Lucide icons consistently; do not use emoji as primary navigation icons.

## 4. Application navigation
Main navigation:
1. Marketplace
2. Wallet
3. My Sessions
4. Mentor Desk

Persistent app-shell elements:
- HunarSetu wordmark
- Demo-member selector
- Current credit balance
- Dark/light theme toggle
- Responsive navigation (sidebar on wide screens, compact navigation on small screens)

## 5. Landing/dashboard
- Display HunarSetu brand and tagline.
- Clearly display college roll number `2601040001`.
- Explain the time-credit exchange concept briefly.
- Provide a prominent entry into the marketplace.
- Show a concise summary: available skills, upcoming sessions, and wallet balance for selected demo member.

## 6. Marketplace UX
- Search field searches title and mentor.
- Category and level filters can be combined with search.
- Sort selector: credit cost or rating.
- Skill cards show title, mentor, category, level, duration, cost, rating, and open slots.
- Fully Booked offers have a clear label and disabled booking action.
- Own offers cannot be booked and should explain why.
- Booking flow shows slot selection, cost, and confirmation.

## 7. Wallet UX
- Prominent current balance.
- Ledger with transaction type, signed amount, date, and related session.
- Visually distinguish booking debits from refunds and mentor earnings.
- Provide a useful empty state.

## 8. My Sessions UX
- Separate upcoming/booked, completed, and cancelled states using tabs or filters.
- Show booking ID, skill, mentor, scheduled time, credits, and status.
- Show cancellation refund policy before confirmation.
- Show rating control only for eligible completed sessions not yet rated.

## 9. Mentor Desk UX
- Offer creation form with validation.
- Require at least one future time slot.
- Show incoming bookings sorted by session start.
- Display completion action only when eligible.
- Show why completion is unavailable when useful.

## 10. Feedback and accessibility
- Use clear success and error notifications.
- Avoid relying on color alone for status.
- Include keyboard-focus states.
- Use semantic headings and labelled controls.
- Support responsive layouts without horizontal overflow.
- Include loading, empty, and API-error states.

## 11. Polish priorities
Prioritize functional clarity, readable typography, consistent spacing, responsive layout, and trustworthy transaction feedback. Avoid excessive animation or visual effects during the three-hour build.
