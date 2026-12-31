import { CheckboxList } from '@/components/ui/CheckboxList';
import { Icon } from '@/components/ui/Icon';
import { Toggle } from '@/components/ui/Toggle';
import { CONTACT_DETAILS, DETAILS, type Detail } from '@/lib/listFile';
import { useDisclosure } from '@/lib/useDisclosure';

const choices = (details: Detail[]) =>
    details.filter(({ always }) => !always).map(({ label }) => label);

const ALL = choices(DETAILS);

const QUICK_PICKS: Record<string, string[]> = {
    'All details': ALL,
    'Contact info only': choices(CONTACT_DETAILS),
};

interface DetailsMenuProps {
    /** Labels of the details left out. */
    hidden: readonly string[];
    onChange: (hidden: string[]) => void;
}

/**
 * "Include All details ⌄": opens into quick picks and a checkbox for each choice. The menu is
 * placed by the nearest `relative` parent, so it can be as wide as the page on phones.
 */
export function DetailsMenu({ hidden, onChange }: DetailsMenuProps) {
    const { open, setOpen, containerRef, buttonRef } = useDisclosure();
    const shown = ALL.filter((label) => !hidden.includes(label));
    const show = (labels: string[]) => onChange(ALL.filter((label) => !labels.includes(label)));
    const quickPick = Object.keys(QUICK_PICKS).find(
        (name) => String(QUICK_PICKS[name]) === String(shown),
    );
    return (
        <div ref={containerRef}>
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-2"
            >
                Include{' '}
                <span className="flex items-center gap-1.5 border-b border-secondary py-1 font-semibold text-secondary">
                    {quickPick ?? `${shown.length} of ${ALL.length} details`}
                    <Icon name="chevron-down" className={`w-4 h-4 ${open ? 'rotate-180' : ''}`} />
                </span>
            </button>
            {open && (
                <div className="absolute right-0 top-full z-20 mt-1.5 w-full border border-muted bg-card-bg p-2 sm:w-max">
                    <Toggle
                        label="Quick picks"
                        options={Object.keys(QUICK_PICKS)}
                        picked={quickPick}
                        onPick={(name) => show(QUICK_PICKS[name]!)}
                    />
                    <CheckboxList
                        legend="Details to include"
                        options={ALL}
                        picked={shown}
                        onChange={show}
                        className="mt-2"
                    />
                </div>
            )}
        </div>
    );
}
