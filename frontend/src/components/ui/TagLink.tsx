import Link from 'next/link';
import type { CategoryParam } from '@/lib/types';

interface TagLinkProps {
    href: string;
    children: React.ReactNode;
    /** `category` tags are purple, `community` tags teal. */
    param: CategoryParam;
}

/**
 * A pill-shaped category link. The 1px border in the text color is what makes it read as
 * a link: the tint fills are barely different from white or cream.
 */
export function TagLink({ href, children, param }: TagLinkProps) {
    const colorClasses =
        param === 'category'
            ? 'bg-tag-purple-bg text-tertiary border-tertiary'
            : 'bg-highlight-alt-border text-secondary border-secondary';

    return (
        <Link
            href={href}
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-medium no-underline hover:underline ${colorClasses}`}
        >
            {children}
        </Link>
    );
}
