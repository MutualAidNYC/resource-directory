import fs from 'node:fs';
import path from 'node:path';
import { Fragment } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { SearchBar } from '@/components/ui/SearchBar';
import { ShareSection } from '@/components/ui/ShareSection';
import { counts, getMapData } from '@/lib/data';
import { BAR, FRAME, PAGE, SECTION_HEADING, SHARE_SECTION_LINK } from '@/lib/styles';
import { site } from '@/site.config';

/** Category icons live in the repo, not Airtable: see "Your own site" in the frontend README. */
const ICON_DIR = 'icons/need_categories';

// Tighter on the narrowest screens, so long words ("Technology") don't break.
const TILE = `flex items-center gap-2.5 max-[359px]:gap-1.5 md:gap-3.5 p-3 max-[359px]:p-2 md:p-4 text-[15px] md:text-base font-semibold ${FRAME}`;

/** Category name to icon filename: lowercase, non-alphanumeric runs to "-". */
function iconSlug(name: string): string {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

/** A category name that may break after each "/" ("Delivery/Transport"), not mid-word. */
function breakAfterSlashes(name: string) {
    return name.split('/').map((part, i) => (
        <Fragment key={i}>
            {i > 0 && (
                <>
                    /<wbr />
                </>
            )}
            {part}
        </Fragment>
    ));
}

/** The home page: search and category tiles to find a service, then ways to share. */
export default function Home() {
    const published = counts();
    const stats = { resources: published.services, groups: published.organizations };
    const [tiles] = site.categories;
    const categories = tiles ? getMapData().categories[tiles.param] : [];

    // Which icons exist on disk, so a category without one falls back to the
    // placeholder dot instead of rendering a broken image.
    const iconFiles = new Set(
        fs
            .readdirSync(path.join(process.cwd(), 'public', ICON_DIR))
            .filter((f) => f.endsWith('.png')),
    );

    // "View all resources" fills out the last row, at each number of columns.
    const rest = (columns: number) => columns - (categories.length % columns);

    return (
        <>
            <section className={`${PAGE} pt-10 pb-11 md:pb-16`}>
                <div className={`${BAR} mb-4`} />
                <h1>{site.name}</h1>
                <p className="mt-3.5 max-w-[600px] text-lg font-semibold tracking-[-0.04em] text-balance text-accent md:text-[22px]">
                    {site.tagline}
                </p>

                <h2 className={`${SECTION_HEADING} mt-9`}>Find what you need</h2>
                <p className="mt-2 mb-3.5 text-lg">
                    Search {stats.resources.toLocaleString()} resources from{' '}
                    {stats.groups.toLocaleString()} groups
                </p>
                <SearchBar />

                {categories.length > 0 && (
                    <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 md:gap-4">
                        {categories.map((category) => (
                            <Link
                                key={category}
                                href={`/services?${tiles.param}=${encodeURIComponent(category)}`}
                                className={`${TILE} bg-card-bg text-tertiary no-underline hover:bg-highlight-alt-border`}
                            >
                                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center max-[359px]:w-7 md:h-10 md:w-10">
                                    {iconFiles.has(`${iconSlug(category)}.png`) ? (
                                        <Image
                                            src={`/${ICON_DIR}/${iconSlug(category)}.png`}
                                            alt=""
                                            width={60}
                                            height={60}
                                            className="h-full w-full object-contain"
                                        />
                                    ) : (
                                        <span className="block h-full w-full rounded-full bg-highlight-alt-border" />
                                    )}
                                </span>
                                <span className="min-w-0">{breakAfterSlashes(category)}</span>
                            </Link>
                        ))}
                        <Link
                            href="/services"
                            style={
                                {
                                    '--rest-2': rest(2),
                                    '--rest-3': rest(3),
                                    '--rest-4': rest(4),
                                } as React.CSSProperties
                            }
                            className={`${TILE} col-[span_var(--rest-2)] justify-center bg-highlight-alt-light text-center text-secondary underline underline-offset-4 hover:bg-highlight-alt sm:col-[span_var(--rest-3)] md:col-[span_var(--rest-4)]`}
                        >
                            View all resources
                        </Link>
                    </div>
                )}
            </section>

            <ShareSection>
                <ul role="list" className="space-y-4 md:space-y-5">
                    <li>
                        {/* Its page holds every service: too much to load ahead. */}
                        <Link href="/list" prefetch={false} className={SHARE_SECTION_LINK}>
                            Make your own list
                        </Link>{' '}
                        of resources to print, save, or share.
                    </li>
                    {site.submitUrl && (
                        <li>
                            <a href={site.submitUrl} className={SHARE_SECTION_LINK}>
                                Submit a resource
                            </a>{' '}
                            that isn’t here yet.
                        </li>
                    )}
                    {site.suggestUrl && (
                        <li>
                            <a href={site.suggestUrl} className={SHARE_SECTION_LINK}>
                                Suggest a change
                            </a>{' '}
                            if information is missing or wrong.
                        </li>
                    )}
                </ul>
            </ShareSection>
        </>
    );
}
