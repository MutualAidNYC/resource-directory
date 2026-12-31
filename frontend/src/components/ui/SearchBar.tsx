/**
 * The home page search: a plain GET form, so it opens /services?q=… even before
 * JavaScript loads (or without it).
 */
export function SearchBar() {
    return (
        <form role="search" action="/services" className="w-full max-w-2xl">
            <label htmlFor="search-input" className="sr-only">
                Search resources
            </label>
            <div className="flex items-center gap-2.5 md:gap-3">
                <input
                    id="search-input"
                    type="text"
                    name="q"
                    placeholder="Search resources"
                    className="h-13 min-w-0 flex-1 border border-muted bg-card-bg px-4 text-lg"
                />
                <button type="submit" className="btn btn-primary">
                    Search
                </button>
            </div>
        </form>
    );
}
