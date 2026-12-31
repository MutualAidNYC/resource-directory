import Link from 'next/link';
import { WebsiteLink } from '@/components/ui/ExternalLink';
import { ListButton } from '@/components/ui/ListButton';
import { PhoneLink } from '@/components/ui/PhoneLink';
import type { Detail } from '@/lib/listFile';
import { BRAND_LABEL, CARD, TITLE_LINK } from '@/lib/styles';
import type { ListedService } from '@/lib/types';

interface ListEntryProps {
    service: ListedService;
    /** The ones to show. Any the service doesn't have are left out. */
    details: Detail[];
    onRemove: () => void;
}

/** One service on the visitor's list, every detail labeled. */
export function ListEntry({ service, details, onRemove }: ListEntryProps) {
    const { id, name } = service;
    return (
        <article className={`${CARD} break-inside-avoid p-5 print:px-4 print:py-3`}>
            <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 text-lg leading-snug">
                    <Link
                        href={`/services/${id}`}
                        // Loading it ahead would tell the server what's on the list.
                        prefetch={false}
                        className={TITLE_LINK}
                    >
                        {name}
                    </Link>
                </h2>
                <ListButton id={id} name={name} onToggle={onRemove} />
            </div>
            <dl className="mt-3 gap-x-10 lg:columns-2 print:mt-1.5 print:leading-snug">
                {details.map(({ label, values, link }) => {
                    const found = values(service);
                    if (found.length === 0) return null;
                    return (
                        <div
                            key={label}
                            className="mb-2 break-inside-avoid gap-x-4 sm:grid sm:grid-cols-[6rem_minmax(0,1fr)] print:mb-0.5"
                        >
                            <dt className={`${BRAND_LABEL} text-sm sm:mt-0.5`}>{label}</dt>
                            <dd className="max-w-prose min-w-0 whitespace-pre-wrap wrap-anywhere">
                                {found.map((value) => (
                                    <div key={value}>
                                        <Value value={value} link={link} name={name} />
                                    </div>
                                ))}
                            </dd>
                        </div>
                    );
                })}
            </dl>
        </article>
    );
}

/** A detail's value, as a link if it's a phone number, email address or website. */
function Value({ value, link, name }: { value: string; link: Detail['link']; name: string }) {
    if (link === 'phone') return <PhoneLink number={value} />;
    if (link === 'email')
        return (
            <a href={`mailto:${value}`} className="underline hover:no-underline">
                {value}
            </a>
        );
    if (link === 'website')
        return (
            <>
                <span className="print:hidden">
                    <WebsiteLink
                        href={value}
                        name={name}
                        className="underline hover:no-underline"
                    />
                </span>
                {/* On paper, the whole address. */}
                <a href={value} className="hidden underline print:inline">
                    {value}
                </a>
            </>
        );
    return value;
}
