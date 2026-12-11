// Date-dependent content (upcoming/presented status, displayDate filtering) changes
// at most once a day, so regenerate daily instead of staying frozen at build time.
export const revalidate = 86400;

export { default } from '@/app/page';
