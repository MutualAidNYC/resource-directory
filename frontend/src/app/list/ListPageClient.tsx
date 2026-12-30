'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { CountLine } from '@/components/ui/CountLine';
import { InlineSelect } from '@/components/ui/InlineSelect';
import { downloadCsv, toCsv } from '@/lib/csv';
import { resources } from '@/lib/format';
import {
    byOrganization,
    CHECK_FIRST,
    CONTACT_DETAILS,
    DETAILS,
    LIBRARY,
    toText,
    UNNAMED,
} from '@/lib/listFile';
import { clearList, updateList, useSavedList } from '@/lib/savedList';
import { TEXT_BUTTON } from '@/lib/styles';
import type { ListedService } from '@/lib/types';
import { site } from '@/site.config';
import { ListEntry } from './ListEntry';
import { ListMenu } from './ListMenu';

/** The visitor's list: its name, a menu to share or save it, a button to clear it, and its services. */
export function ListPageClient({ services }: { services: ListedService[] }) {
    const list = useSavedList();
    const [status, setStatus] = useState('');
    const countRef = useRef<HTMLParagraphElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    if (!list) return null;

    const title = list.name.trim() || UNNAMED;
    const listed = services.filter((s) => list.ids.includes(s.id)).sort(byOrganization);
    const details = list.contactOnly ? CONTACT_DETAILS : DETAILS;
    const countText =
        listed.length > 0 ? `${resources(listed.length)} on your list` : 'Nothing on your list yet';

    /**
     * A removed service takes its button with it: once the page redraws, focus the button that
     * took its place (or the one before), or the count when the list is empty.
     */
    const focusAfterRemoving = (index: number) =>
        requestAnimationFrame(() => {
            const left = listRef.current?.children ?? [];
            const next = left[Math.min(index, left.length - 1)]?.querySelector('button');
            (next ?? countRef.current)?.focus();
        });

    const text = () => toText(listed, title, details);

    const share = async () => {
        setStatus('');
        try {
            // No `title`: some apps add it above the text, which already starts with it.
            await navigator.share({ text: text() });
        } catch (e) {
            // AbortError: they closed the share menu.
            if ((e as Error).name === 'AbortError') return;
            console.error(e);
            setStatus('Sharing didn’t work. Copy your list instead.');
        }
    };

    const copy = async () => {
        setStatus('');
        try {
            await navigator.clipboard.writeText(text());
            setStatus('List copied. Paste it into an email or message.');
        } catch (e) {
            console.error(e);
            setStatus('Copying didn’t work. Print or download your list instead.');
        }
    };

    return (
        <>
            <div className="mb-6 hidden print:block">
                <h1 className="text-[2rem]">{title}</h1>
                <p className="mt-2">
                    From the{' '}
                    <Link href="/" className="underline">
                        {LIBRARY}
                    </Link>{' '}
                    ({new URL(site.owner.url).host}).
                </p>
                <p>{CHECK_FIRST}</p>
                <p>
                    Created {new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}.
                    {site.dataLicense && (
                        <>
                            {' '}
                            Shared under a{' '}
                            <a href={site.dataLicense.url} className="underline">
                                {site.dataLicense.name}
                            </a>{' '}
                            license.
                        </>
                    )}
                </p>
            </div>
            {listed.length > 0 && (
                <div className="mt-4 print:hidden">
                    <p className="text-lg">
                        The list exists only in this browser tab. Share, print, or download to keep
                        it.
                    </p>
                    <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4 bg-section-alt p-5">
                        <div className="min-w-0 flex-1 basis-72">
                            <label htmlFor="list-name" className="mb-1.5 block font-bold">
                                List name (optional)
                            </label>
                            <input
                                id="list-name"
                                type="text"
                                maxLength={80}
                                autoComplete="off"
                                value={list.name}
                                onChange={(e) => updateList({ name: e.target.value })}
                                className="w-full border border-muted bg-card-bg px-3 py-2.5 text-base"
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            <ListMenu
                                options={[
                                    // Not in every browser (Firefox on computers).
                                    ...('share' in navigator
                                        ? [{ label: 'Share', onPick: share }]
                                        : []),
                                    { label: 'Copy as text', onPick: copy },
                                    {
                                        label: 'Print or save as PDF',
                                        onPick: () => window.print(),
                                    },
                                    {
                                        label: 'Download spreadsheet (CSV)',
                                        onPick: () => downloadCsv(toCsv(listed, details), title),
                                    },
                                ]}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (!window.confirm('Remove everything from your list?'))
                                        return;
                                    clearList();
                                    focusAfterRemoving(0);
                                }}
                                className={TEXT_BUTTON}
                            >
                                Clear list
                            </button>
                        </div>
                    </div>
                    <p role="status" className="mt-3">
                        {status}
                    </p>
                </div>
            )}

            <div className="mt-6 mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 print:hidden">
                <div className="mr-auto">
                    <CountLine
                        ref={countRef}
                        text={countText}
                        status={[countText, list.contactOnly && 'contact info only']
                            .filter(Boolean)
                            .join(', ')}
                    />
                </div>
                {listed.length > 0 && (
                    <InlineSelect
                        label="Show"
                        value={list.contactOnly ? 'contact' : 'all'}
                        onChange={(to) => updateList({ contactOnly: to === 'contact' })}
                    >
                        <option value="all">All details</option>
                        <option value="contact">Contact info only</option>
                    </InlineSelect>
                )}
            </div>

            {listed.length > 0 ? (
                <ul ref={listRef} role="list" className="flex flex-col gap-4 print:gap-2">
                    {listed.map((service, i) => (
                        <li key={service.id}>
                            <ListEntry
                                service={service}
                                details={details}
                                onRemove={() => focusAfterRemoving(i)}
                            />
                        </li>
                    ))}
                </ul>
            ) : (
                <>
                    <p className="mb-6 text-lg">
                        Use the + button on any resource to add it here. Then you can share, print,
                        or download your list.
                    </p>
                    <Link href="/services" className="btn btn-secondary">
                        Find resources
                    </Link>
                </>
            )}
        </>
    );
}
