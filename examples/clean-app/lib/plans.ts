// A user can open a paid lesson while their subscription is active.
// The database enforces the same rule in the lessons policy; this only drives the UI.
export function isActive(subscription: { status: string; current_period_end: string } | null) {
  if (!subscription) return false;
  return subscription.status === "active" && new Date(subscription.current_period_end) > new Date();
}
