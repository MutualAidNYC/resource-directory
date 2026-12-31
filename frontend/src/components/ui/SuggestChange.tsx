'use client';

import { useEffect, useRef, useState } from 'react';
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
    const frameRef = useRef<HTMLIFrameElement>(null);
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

    // Make the frame as tall as the Airtable form in it, and turn off the form's own scrolling.
    // Otherwise, on a phone, swiping on the form scrolls the form instead of the page.
    // The message keys come from Airtable's embed script (embed_snippet_v1.js).
    useEffect(() => {
        const onMessage = ({ source, origin, data }: MessageEvent) => {
            const frame = frameRef.current;
            if (!frame || source !== frame.contentWindow) return;
            // 0 while the form is closed.
            if (data?.key !== 'airtableEmbedContentDidResize' || !data.height) return;
            frame.style.height = `${data.height}px`;
            frame.contentWindow?.postMessage({ key: 'airtableDisableScrollbar' }, origin);
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, []);

    if (!formUrl && !site.suggestUrl) return null;

    return (
        <ShareSection
            id={SUGGEST_ID}
            below={
                <div id="suggest-form" hidden={!open}>
                    {/* The height until the form reports its own, or for a form that doesn't. */}
                    {formUrl && open !== undefined && (
                        <iframe
                            ref={frameRef}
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
