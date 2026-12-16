export const productHuntUrl = 'https://www.producthunt.com/products/dottape';

// Product Hunt launch day runs from midnight to midnight in Los Angeles.
const launchStartsAt = Date.parse('2026-12-16T08:00:00Z');
export const launchEndsAt = Date.parse('2026-12-17T08:00:00Z');

export function isLaunchDay(now = Date.now()) {
  return now >= launchStartsAt && now < launchEndsAt;
}
