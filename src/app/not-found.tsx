import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

/** Replaces the framework's 404, whose own colour scheme follows the OS and hid the header text. */
export default function NotFound() {
  return <div className="page-width parcel-workspace grid justify-items-start gap-3">
    <h1 className="text-4xl">Page not found</h1>
    <p className="text-muted-foreground">Check the address, or start again from the home page.</p>
    <Link href="/" className={buttonVariants()}>Go to home</Link>
  </div>;
}
