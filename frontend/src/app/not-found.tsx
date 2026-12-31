import Link from 'next/link';
import { PAGE } from '@/lib/styles';

/**
 * Custom 404 Not Found page.
 */
export default function NotFound() {
    return (
        <div className={`${PAGE} py-16`}>
            <div className="max-w-md mx-auto text-center">
                {/* Title */}
                <h1 className="mb-4">Page not found</h1>

                {/* Description */}
                <p className="mb-8">
                    Sorry, we couldn&apos;t find the page you&apos;re looking for. It may have been
                    moved or deleted.
                </p>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Link href="/" className="btn btn-secondary">
                        Back to homepage
                    </Link>
                    <Link href="/services" className="btn btn-primary">
                        Search for resources
                    </Link>
                </div>
            </div>
        </div>
    );
}
