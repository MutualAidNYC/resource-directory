import { DetailsLink } from '@/components/ui/DetailsLink';
import { Icon } from '@/components/ui/Icon';
import { ListButton } from '@/components/ui/ListButton';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { TagList } from '@/components/ui/TagList';
import { WebsiteLink } from '@/components/ui/ExternalLink';
import { externalHref, formatMonth } from '@/lib/format';
import { CARD, ICON_PILL } from '@/lib/styles';
import type { Tag } from '@/lib/types';

interface ServiceCardProps {
    id: string;
    name: string;
    description?: string;
    url?: string;
    /** Every location's address. */
    addresses?: string[];
    /** The organization line; left out on organization pages, which already name it. */
    organizationName?: string;
    /** Phone numbers: organization pages only (the services list leaves them for the detail page). */
    phones?: string[];
    /** Organization pages only, like `phones`. */
    email?: string;
    tags?: Tag[];
    /** When the details were last confirmed (YYYY-MM-DD), shown as "Checked October 2026". */
    assuredDate?: string;
    /** Shows "View on map" (services list, services with a pin). */
    onViewOnMap?: () => void;
}

/**
 * A service in a list: the services list, or an organization's page (no organization
 * line, tags or map button; phone numbers and email instead).
 */
export function ServiceCard({
    id,
    name,
    description,
    url,
    addresses = [],
    organizationName,
    phones = [],
    email,
    tags = [],
    assuredDate,
    onViewOnMap,
}: ServiceCardProps) {
    const website = externalHref(url);
    const checked = formatMonth(assuredDate);

    return (
        <article className={`${CARD} @container flex flex-col h-full p-5`}>
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <h3 className="min-w-0 flex-1 basis-48">{name}</h3>
                <div className="flex-none -mt-0.5 mb-1.5 flex items-center gap-1.5">
                    {onViewOnMap && (
                        <button
                            type="button"
                            onClick={onViewOnMap}
                            className={`${ICON_PILL} bg-card-bg px-3 h-[34px]`}
                        >
                            <Icon name="pin" className="w-[18px] h-[18px]" />
                            <span className="@max-[420px]:hidden">View on map</span>
                            <span className="hidden @max-[420px]:inline">Map</span>
                            <span className="sr-only">: {name}</span>
                        </button>
                    )}
                    <ListButton id={id} name={name} />
                </div>
            </div>

            {organizationName && (
                <p className="mt-1 flex items-start gap-2 text-secondary">
                    <Icon
                        name="group"
                        label="Group / organization"
                        className="w-[18px] h-[18px] mt-0.5 shrink-0"
                    />
                    <span>{organizationName}</span>
                </p>
            )}

            {addresses.length > 0 && (
                <div className="mt-3 flex flex-col gap-2 text-secondary">
                    {addresses.map((address) => (
                        <p key={address} className="flex items-start gap-2">
                            <Icon
                                name="pin"
                                label="address"
                                className="w-[18px] h-[18px] mt-0.5 shrink-0"
                            />
                            <span>{address}</span>
                        </p>
                    ))}
                </div>
            )}

            {(website || phones.length > 0 || email) && (
                <div className="mt-3 flex flex-col gap-2">
                    {website && (
                        <p className="flex items-center gap-2">
                            <Icon name="link" className="w-[18px] h-[18px] shrink-0" />
                            <WebsiteLink
                                href={website}
                                name={name}
                                className="underline hover:no-underline text-accent"
                                linkOnly
                            />
                        </p>
                    )}
                    {phones.map((phone) => (
                        <p key={phone} className="flex items-center gap-2">
                            <Icon
                                name="phone"
                                label="phone"
                                className="w-[18px] h-[18px] shrink-0"
                            />
                            <PhoneLink number={phone} />
                        </p>
                    ))}
                    {email && (
                        <p className="flex items-center gap-2">
                            <Icon
                                name="email"
                                label="email"
                                className="w-[18px] h-[18px] shrink-0"
                            />
                            <a
                                href={`mailto:${email}`}
                                className="underline hover:no-underline break-all"
                            >
                                {email}
                            </a>
                        </p>
                    )}
                </div>
            )}

            {checked && (
                <p className="mt-3 flex items-start gap-2 text-secondary">
                    <Icon name="calendar-check" className="w-[18px] h-[18px] mt-0.5 shrink-0" />
                    <span>
                        Checked <time dateTime={assuredDate}>{checked}</time>
                    </span>
                </p>
            )}

            {description && <p className="mt-3 line-clamp-2">{description}</p>}

            <div className="mt-auto pt-4 flex flex-col gap-5">
                {tags.length > 0 && <TagList name={name} tags={tags} />}
                <DetailsLink href={`/services/${id}`} name={name} />
            </div>
        </article>
    );
}
