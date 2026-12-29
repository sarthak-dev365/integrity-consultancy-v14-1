// Compatibility for bookmarks from the previous release.
import { redirect } from 'next/navigation';

export const metadata = { robots: { index: false, follow: false } };
export default function LegacyAdminLogin() {
  redirect('/admin/login');
}
