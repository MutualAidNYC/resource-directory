'use client';

import { Icon } from './Icon';
import { useDisclosure } from '@/lib/useDisclosure';
import type { SiteLink } from '@/site.config';

interface NavSubmenuProps {
    /** The button label shown in the nav bar. */
    label: string;
    /** Links shown in the dropdown. */
    items: SiteLink[];
}

/** A header button that opens a submenu of links. */
export function NavSubmenu({ label, items }: NavSubmenuProps) {
    const { open, setOpen, containerRef, buttonRef } = useDisclosure();

    return (
        <div ref={containerRef} className="relative">
            <button
                ref={buttonRef}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="nav-link inline-flex items-center gap-1 bg-transparent border-0"
            >
                {label}
                <Icon name="chevron-down" className="w-3 h-3" />
            </button>

            {open && (
                <ul className="absolute right-0 top-full mt-2 bg-black text-white py-2 min-w-max z-50">
                    {items.map((item) => (
                        <li key={item.href}>
                            <a href={item.href} className="nav-link block px-5 py-2">
                                {item.label}
                            </a>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
