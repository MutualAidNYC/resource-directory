'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Icon } from './Icon';
import { NavSubmenu } from './NavSubmenu';
import { site } from '@/site.config';

/**
 * The header links: the directory's home, then `site.nav`. Desktop opens submenus from a
 * button; the phone menu lists their links flat, under their label.
 */
function NavItems({ phone }: { phone?: boolean }) {
    const link = phone ? 'nav-link block py-2' : 'nav-link';
    return (
        <>
            <li>
                <Link href="/" className={link}>
                    {site.name}
                </Link>
            </li>
            {site.nav.map((entry) =>
                !('items' in entry) ? (
                    <li key={entry.label}>
                        <a href={entry.href} className={link}>
                            {entry.label}
                        </a>
                    </li>
                ) : phone ? (
                    <Fragment key={entry.label}>
                        <li className="text-white/60 text-sm font-semibold tracking-tight pt-3 pb-1">
                            {entry.label}
                        </li>
                        {entry.items.map((item) => (
                            <li key={item.href}>
                                <a href={item.href} className={`${link} pl-3`}>
                                    {item.label}
                                </a>
                            </li>
                        ))}
                    </Fragment>
                ) : (
                    <li key={entry.label}>
                        <NavSubmenu label={entry.label} items={entry.items} />
                    </li>
                ),
            )}
        </>
    );
}

/**
 * Site header: the owner's logo and the links in `site.config.ts`.
 */
export function Header() {
    const pathname = usePathname();
    // The page the phone menu was opened on: it closes when the page changes (e.g. from the
    // sub-nav below it).
    const [openOn, setOpenOn] = useState<string | null>(null);
    const mobileOpen = openOn === pathname;
    const headerRef = useRef<HTMLElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    // Escape closes the phone menu; from inside the header, focus goes back to the menu
    // button, not to the page top (as in useDisclosure).
    useEffect(() => {
        if (!mobileOpen) return;
        function onKeyDown(e: KeyboardEvent) {
            if (e.key !== 'Escape') return;
            if (headerRef.current?.contains(document.activeElement)) {
                menuButtonRef.current?.focus();
            }
            setOpenOn(null);
        }
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [mobileOpen]);

    return (
        <header ref={headerRef} className="w-full bg-secondary">
            {/* Wide margins only from md up: on phones they pushed the logo and menu button to the middle. */}
            <div className="w-full px-4 md:px-[50px]">
                {/* ── Header row */}
                <div className="flex h-[80px] xl:h-[160px] items-center justify-between md:mx-[42.36px]">
                    {/* Logo */}
                    <a href={site.owner.url} className="flex items-center gap-3">
                        <Image
                            src="/logo.png"
                            alt={site.owner.name}
                            width={130}
                            height={130}
                            className="w-[60px] h-[60px] xl:w-[120px] xl:h-[120px]"
                        />
                    </a>

                    {/* Hamburger — mobile only */}
                    <button
                        ref={menuButtonRef}
                        aria-expanded={mobileOpen}
                        aria-controls={mobileOpen ? 'mobile-nav' : undefined}
                        aria-label={mobileOpen ? 'Close menu' : 'Menu'}
                        onClick={() => setOpenOn(mobileOpen ? null : pathname)}
                        className="xl:hidden text-white p-2 -mr-2"
                    >
                        <Icon name={mobileOpen ? 'close' : 'menu'} className="w-6 h-6" />
                    </button>

                    {/* Desktop nav — always visible at xl+. No wrapping: below xl the links
                        would split onto two lines, so the menu button takes over there. */}
                    <nav className="hidden xl:flex" aria-label="Main navigation">
                        <ul className="flex items-center list-none m-0 p-0 whitespace-nowrap divide-x divide-white/40 *:px-3 *:last:pr-0">
                            <NavItems />
                        </ul>
                    </nav>
                </div>

                {/* ── Mobile nav panel. Same name as the desktop nav: only one shows at a time.
                    A link to the page already open doesn't change the path, so close on any link. */}
                {mobileOpen && (
                    <nav
                        id="mobile-nav"
                        aria-label="Main navigation"
                        className="xl:hidden py-4 border-t border-white/20"
                        onClick={(e) => {
                            if ((e.target as Element).closest('a')) setOpenOn(null);
                        }}
                    >
                        <ul className="flex flex-col gap-1 list-none m-0 p-0">
                            <NavItems phone />
                        </ul>
                    </nav>
                )}
            </div>
        </header>
    );
}
