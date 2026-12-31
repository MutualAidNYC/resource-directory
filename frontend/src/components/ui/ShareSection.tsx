import { PAGE, SECTION_HEADING, SHARE_SECTION_LINK } from '@/lib/styles';
import { site } from '@/site.config';

/** The `id` of a detail page's share section, for the link to it. Not in `SuggestChange`, a client
 * component: `ContactList` couldn't read it from there. */
export const SUGGEST_ID = 'suggest-a-change';

interface ShareSectionProps {
    /** For links to the section from higher on the page. */
    id?: string;
    /** How to help. */
    children: React.ReactNode;
    /** Full width, under the rest. */
    below?: React.ReactNode;
}

/** "Share what you know": full width and purple, it ends the home, list and detail pages. */
export function ShareSection({ id, children, below }: ShareSectionProps) {
    return (
        <section
            id={id}
            aria-labelledby="share-heading"
            className="mt-auto bg-tertiary py-11 text-white md:py-[72px]"
        >
            <div className={PAGE}>
                <div className="grid gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
                    <h2 id="share-heading" className={`${SECTION_HEADING} text-white`}>
                        Share what you know
                    </h2>
                    <div className="text-lg md:text-[22px] md:leading-normal">{children}</div>
                </div>
                {below}
            </div>
        </section>
    );
}

/** The share section on the list pages, for people who didn't find what they came for. */
export function SubmitSection() {
    if (!site.submitUrl) return null;
    return (
        <ShareSection>
            <p>
                <a href={site.submitUrl} className={SHARE_SECTION_LINK}>
                    Submit a resource
                </a>{' '}
                that isn’t here yet.
            </p>
        </ShareSection>
    );
}
