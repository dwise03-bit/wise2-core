import { redirect } from 'next/navigation';

export const metadata = {
  title: 'The Dog & Pony Show | WISE²',
  robots: { index: false, follow: false },
};

export default function DemoRedirectPage() {
  redirect('/dogandpony');
}
