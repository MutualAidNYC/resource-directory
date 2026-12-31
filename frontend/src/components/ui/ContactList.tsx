import { ExternalLink, WebsiteLink } from '@/components/ui/ExternalLink';
import { Icon } from '@/components/ui/Icon';
import { PhoneLink } from '@/components/ui/PhoneLink';
import { SUGGEST_ID } from '@/components/ui/ShareSection';
import { formatAddress, formatDate } from '@/lib/format';
import { placeName } from '@/lib/locations';
import { BRAND_LABEL, TEXT_BOX } from '@/lib/styles';
import type { Location } from '@/lib/types';
import { site } from '@/site.config';

interface ContactListProps {
    /** The service or organization, for the website link's name. */
    name: string;
    /** A safe link from `externalHref`. */
    website?: string;
    phones: string[];
    email?: string;
    /** Each location's addresses are listed once, in this order. */
    locations: Location[];
    /** Services only: HSDS `assured_date`, when someone last confirmed the details, not when
     * the record changed. */
    checked?: string;
}

/**
 * A detail page's contact information, website first: a white box, with when it was last
 * checked and a link to the "Suggest a change" section. Only that last line when there's no
 * contact information.
 */
export function ContactList({
    name,
    website,
    phones,
    email,
    locations,
    checked,
}: ContactListProps) {
    const addresses = locations
        .flatMap((loc) =>
            (loc.addresses ?? [])
                .map((address) => ({
                    id: address.id,
                    name: loc.name,
                    place: placeName(loc.name, formatAddress(address)),
                    text: formatAddress(address),
                }))
                .filter((address) => address.text),
        )
        .filter((address, i, all) => all.findIndex((a) => a.id === address.id) === i);
    const checkedOn = formatDate(checked);
    const canSuggest = site.suggestFormUrl || site.suggestUrl;

    const footer = (checkedOn || canSuggest) && (
        <p className="flex flex-wrap items-start gap-x-4 gap-y-1 text-secondary">
            {checkedOn && (
                <span className="flex items-start gap-2">
                    <Icon name="calendar-check" className="mt-0.5 h-5 w-5 shrink-0" />
                    <span>
                        Details last checked: <time dateTime={checked}>{checkedOn}</time>. Some
                        details may have changed.
                    </span>
                </span>
            )}
            {canSuggest && (
                <a href={`#${SUGGEST_ID}`} className="underline hover:no-underline">
                    See a mistake?
                </a>
            )}
        </p>
    );

    if (!website && phones.length === 0 && !email && addresses.length === 0)
        return footer && <div className="mt-6">{footer}</div>;

    return (
        <div className={`${TEXT_BOX} mt-6`}>
            <dl className="flex flex-wrap gap-x-12 gap-y-5">
                {website && (
                    <Entry label="Website">
                        <WebsiteLink
                            href={website}
                            name={name}
                            className="underline hover:no-underline"
                        />
                    </Entry>
                )}
                {phones.length > 0 && (
                    <Entry label="Phone">
                        {phones.map((phone) => (
                            <div key={phone}>
                                <PhoneLink number={phone} />
                            </div>
                        ))}
                    </Entry>
                )}
                {email && (
                    <Entry label="Email">
                        <a
                            href={`mailto:${email}`}
                            className="underline hover:no-underline break-all"
                        >
                            {email}
                        </a>
                    </Entry>
                )}
                {addresses.length > 0 && (
                    <Entry label="Address">
                        {addresses.map((address) => (
                            <div key={address.id} className="mt-3 first:mt-0 lg:max-w-64">
                                {address.place && <p>{address.place}</p>}
                                <address className="not-italic">{address.text}</address>
                                <ExternalLink
                                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.text)}`}
                                    context={`to ${address.name || address.text}`}
                                    className="underline hover:no-underline"
                                >
                                    Get directions
                                </ExternalLink>
                            </div>
                        ))}
                    </Entry>
                )}
            </dl>
            {footer && <div className="mt-5 border-t border-highlight-alt pt-4">{footer}</div>}
        </div>
    );
}

function Entry({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className={`${BRAND_LABEL} text-sm`}>{label}</dt>
            <dd className="mt-1 text-lg">{children}</dd>
        </div>
    );
}
