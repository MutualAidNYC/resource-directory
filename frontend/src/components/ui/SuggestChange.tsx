'use client';

import { useState } from 'react';
import { ExternalLink } from '@/components/ui/ExternalLink';
import { Icon } from '@/components/ui/Icon';
import { site } from '@/site.config';

interface SuggestChangeProps {
    /** The page's organization, or on a service's page, the service's. */
    organization?: string;
    /** On a service's page, the service. */
    service?: string;
}

/**
 * "Suggest a change" on a detail page: a button that opens the change form there, filled in
 * (`suggestFormUrl` in the config), or else a link to `suggestUrl`. The form is another
 * site's, so it's added only once someone opens it. It stays when closed, to keep what they
 * typed.
 */
export function SuggestChange({ organization, service }: SuggestChangeProps) {
    const [opened, setOpened] = useState(false);
    const name = service ?? organization;

    if (!site.suggestFormUrl) {
        return (
            site.suggestUrl && (
                <p className="mt-4 text-lg">
                    <ExternalLink
                        href={site.suggestUrl}
                        context={`to ${name}`}
                        className="underline hover:no-underline"
                    >
                        Suggest a change
                    </ExternalLink>
                </p>
            )
        );
    }

    return (
        <details className="group mt-4" onToggle={() => setOpened(true)}>
            <summary className="btn btn-secondary w-fit cursor-pointer gap-2 list-none [&::-webkit-details-marker]:hidden">
                Suggest a change
                <Icon name="chevron-down" className="w-4 h-4 group-open:rotate-180" />
            </summary>
            {/* Ends just below the form's last line. If the form gets longer, can raise the height to avoid scrolling. */}
            {opened && (
                <iframe
                    src={site.suggestFormUrl(organization, service)}
                    title={`Suggest a change to ${name}`}
                    className="mt-4 w-full max-w-3xl h-[990px] sm:h-[850px] border border-muted bg-white"
                />
            )}
        </details>
    );
}
