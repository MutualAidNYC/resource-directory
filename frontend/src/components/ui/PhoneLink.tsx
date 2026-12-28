import { phoneLink } from '@/lib/format';

/** A phone number that dials when it can, or its text when it can't ("Text HOME to 741741"). */
export function PhoneLink({ number }: { number: string }) {
    const { text, href } = phoneLink(number);
    if (!href) return <span>{text}</span>;
    return (
        <a href={href} className="underline hover:no-underline">
            {text}
        </a>
    );
}
