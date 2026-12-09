/**
 * The home page search: a plain GET form, so it opens /services?q=… even before
 * JavaScript loads (or without it).
 */
export function SearchBar() {
    return (
        <form role="search" action="/services" className="w-full max-w-2xl">
            <div className="relative flex items-center">
                <label htmlFor="search-input" className="sr-only">
                    Search resources
                </label>
                <input
                    id="search-input"
                    type="text"
                    name="q"
                    placeholder="Search resources"
                    className="w-full rounded-full border border-muted bg-card-bg h-14 text-lg pl-6 pr-28"
                />
                <button
                    type="submit"
                    className="absolute right-2 rounded-full bg-secondary text-white font-header font-semibold px-5 py-2.5 transition-opacity hover:opacity-70"
                >
                    Search
                </button>
            </div>
        </form>
    );
}
