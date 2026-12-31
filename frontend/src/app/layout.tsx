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

/** The deployed site's address. Without it, Next.js would link the share image at localhost,
 * so the image is left out. */
const siteUrl = process.env.PRODUCTION_URL;

export const metadata: Metadata = {
    metadataBase: siteUrl ? new URL(siteUrl) : undefined,
    title: {
        default: `${site.owner.name} ${site.name}`,
        template: `%s | ${site.name}`,
    },
    description: site.description,
    // Next.js adds each page's own title and description, and copies it all to the Twitter tags.
    // A page that sets `openGraph` replaces all of this, image included.
    openGraph: {
        type: 'website',
        siteName: site.name,
        images: siteUrl
            ? { url: '/share-preview.png', width: 1200, height: 630, alt: site.shareImageAlt }
            : undefined,
    },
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
                {/* A column, so on a short page `ShareSection` (`mt-auto`) sits against the footer. */}
                <main id="main-content" className="flex flex-1 flex-col print:block">
                    {children}
                </main>
                <Footer />
            </body>
        </html>
    );
}
