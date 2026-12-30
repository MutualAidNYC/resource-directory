import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Pagination, paginate } from '@/components/ui/Pagination';

const items = Array.from({ length: 60 }, (_, i) => i + 1);

describe('paginate', () => {
    it('shows the first 24 by default', () => {
        expect(paginate(items, '', '')).toEqual({
            shown: items.slice(0, 24),
            page: 1,
            pageCount: 3,
            perPage: '',
            range: '1–24',
        });
    });

    it.each(['0', '-2', 'abc'])('shows page 1 for a bad page: %s', (page) =>
        expect(paginate(items, page, '').page).toBe(1),
    );

    it.each(['24', '10', 'abc'])('shows 24, left out of the URL, for per=%s', (per) =>
        expect(paginate(items, '', per)).toMatchObject({ perPage: '', pageCount: 3 }),
    );

    it('shows the last page for a page past the end', () => {
        expect(paginate(items, '99', '48')).toMatchObject({ page: 2, range: '49–60' });
        expect(paginate(items.slice(0, 25), '99', '')).toMatchObject({ page: 2, range: '25' });
    });

    it('shows everything on one page for "all"', () => {
        expect(paginate(items, '2', 'all')).toMatchObject({ shown: items, page: 1, pageCount: 1 });
    });

    it.each(['', 'all'])('gives an empty list one empty page (per=%s)', (per) =>
        expect(paginate([], '2', per)).toMatchObject({ shown: [], page: 1, pageCount: 1 }),
    );
});

describe('Pagination', () => {
    const render = (page: number, pageCount: number) =>
        renderToStaticMarkup(
            <Pagination
                page={page}
                pageCount={pageCount}
                href={(p) => `?page=${p}`}
                onPage={() => {}}
            />,
        );
    const labels = (html: string) =>
        [...html.matchAll(/<li>(.*?)<\/li>/g)].map(([, item]) =>
            item
                .split(/<[^>]+>/)
                .join('')
                .replace('Page ', ''),
        );

    it('links the first and last pages and the ones beside this one', () => {
        expect(labels(render(5, 12)).join(' ')).toBe('Previous 1 … 4 5 6 … 12 Next');
        expect(labels(render(1, 3)).join(' ')).toBe('1 2 3 Next');
        expect(labels(render(3, 3)).join(' ')).toBe('Previous 1 2 3');
    });

    it('marks only the current page, and keeps page 1 out of the URL', () => {
        const html = render(2, 3);
        expect(html.match(/href="[^"]*" aria-current="page"/g)).toEqual([
            'href="?page=2" aria-current="page"',
        ]);
        expect(html).toContain('href="?page="');
        expect(html).not.toContain('href="?page=1"');
    });

    it('shows nothing for one page', () => expect(render(1, 1)).toBe(''));
});
