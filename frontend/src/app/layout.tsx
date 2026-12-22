import type { Metadata } from 'next';
import { Francois_One, Karla, Poppins } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/ui/Header';
import { Footer } from '@/components/ui/Footer';
import { LibraryNav } from '@/components/ui/LibraryNav';
import { site } from '@/site.config';

const karla = Karla({
    variable: '--font-karla',
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
});

const poppins = Poppins({
    variable: '--font-poppins',
    subsets: ['latin'],
    weight: ['500', '600', '700', '900'],
});

// Short labels above headings and beside values (brand guide).
const francoisOne = Francois_One({
    variable: '--font-francois',
    subsets: ['latin'],
    weight: '400',
});

export const metadata: Metadata = {
    title: {
        default: `${site.owner.name} ${site.name}`,
        template: `%s | ${site.name}`,
    },
    description: site.description,
    // TODO: add open graph metadata
    // TODO: Site under development should not be in search results. Delete this line when
    // the site is in production at resources.mutualaid.nyc.
    robots: { index: false },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        // Smooth scrolling (globals.css) for in-page links only: Next turns it off during
        // page changes when it sees this attribute.
        <html lang="en" data-scroll-behavior="smooth">
            <body
                className={`${karla.variable} ${poppins.variable} ${francoisOne.variable} antialiased min-h-screen flex flex-col`}
            >
                <a
                    href="#main-content"
                    className="absolute left-1 top-0 z-[100] bg-white -translate-y-full py-4 px-6 
          font-bold underline focus:translate-y-1 transition"
                >
                    Skip to main content
                </a>
                <Header />
                <LibraryNav />
                <main id="main-content" className="flex-1">
                    {children}
                </main>
                <Footer />
            </body>
        </html>
    );
}
