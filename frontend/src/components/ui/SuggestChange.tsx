'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { Icon } from '@/components/ui/Icon';
import { ShareSection, SUGGEST_ID } from '@/components/ui/ShareSection';
import { SHARE_SECTION_LINK } from '@/lib/styles';
import { site } from '@/site.config';

interface SuggestChangeProps {
    /** The page's organization, or on a service's page, the service's. */
    organization?: string;
    /** On a service's page, the service. */
    service?: string;
}

/**
 * The share section that ends a detail page. "Suggest a change" opens the change form there,
 * filled in (`suggestFormUrl` in the config), or else links to `suggestUrl`; nothing without either.
 * The form is another site's, so it's added only once someone opens it. It stays when
 * closed, to keep what they typed.
 */
export function SuggestChange({ organization, service }: SuggestChangeProps) {
    // Undefined until first opened.
    const [open, setOpen] = useState<boolean>();
    const name = service ?? organization;
    const formUrl = site.suggestFormUrl?.(organization, service);

    // Links to the section from higher on the page open the form too: on a short page it's
    // already in view, so a jump alone would look like nothing happened. React adds the form
    // before the browser follows the link, so there's room to scroll.
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if ((e.target as Element).closest(`a[href="#${SUGGEST_ID}"]`)) setOpen(true);
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);

    if (!formUrl && !site.suggestUrl) return null;

    return (
        <ShareSection
            id={SUGGEST_ID}
            below={
                <div id="suggest-form" hidden={!open}>
                    {/* Ends just below the form's last line. If the form gets longer, can raise the height to avoid scrolling. */}
                    {formUrl && open !== undefined && (
                        <iframe
                            src={formUrl}
                            title={`Suggest a change to ${name}`}
                            className="mt-8 h-[990px] w-full max-w-3xl bg-white sm:h-[850px]"
                        />
                    )}
                </div>
            }
        >
            <p className="mb-5">
                If something here is wrong, like a phone number or an address, help us fix it for
                everyone.
            </p>
            {formUrl ? (
                <button
                    type="button"
                    aria-expanded={!!open}
                    aria-controls="suggest-form"
                    onClick={() => setOpen(!open)}
                    className="btn gap-2 border-2 border-highlight text-base text-highlight hover:bg-highlight hover:text-tertiary hover:opacity-100"
                >
                    Suggest a change
                    <Icon name="chevron-down" className={`h-4 w-4 ${open ? 'rotate-180' : ''}`} />
                </button>
            ) : (
                <ExternalLink
                    href={site.suggestUrl!}
                    context={`to ${name}`}
                    className={SHARE_SECTION_LINK}
                >
                    Suggest a change
                </ExternalLink>
            )}
        </ShareSection>
    );
}
