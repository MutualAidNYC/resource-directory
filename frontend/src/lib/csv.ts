import { LIBRARY, UNNAMED, type Detail } from '@/lib/listFile';
import type { ListedService } from '@/lib/types';
import { site } from '@/site.config';

function cell(value: string): string {
    // Spreadsheets run a cell that starts with one of these as a formula; the ' makes it text.
    const text = value.trim().replace(/^[=+\-@]/, "'$&");
    return `"${text.replaceAll('"', '""')}"`;
}

/** The services as CSV, one row each, under a header row. */
export function toCsv(services: ListedService[], details: Detail[]): string {
    // On every row, so it stays through sorting and copying.
    const source = [LIBRARY, site.dataLicense?.name].filter(Boolean).join(', ');
    const rows = [
        ['Resource', ...details.map(({ label }) => label), 'Source', 'Source URL'],
        ...services.map((service) => [
            service.name,
            ...details.map(({ values }) => values(service).join('; ')),
            source,
            site.owner.url,
        ]),
    ];
    // Without the byte order mark (\uFEFF), Excel garbles accents and curly quotes.
    return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

/** Saves the CSV as a file named after the list. */
export function downloadCsv(csv: string, title: string) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    // Without the characters that file names can't have, on one system or another.
    link.download = `${title.replace(/[\\/:*?"<>|]/g, ' ').trim() || UNNAMED}.csv`;
    link.click();
    // Not at once: Safari may still be reading it.
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
