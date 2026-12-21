// Drives the top progress bar (components/top-progress.tsx) for work that isn't a link click,
// e.g. a button that calls the server. Call stopProgress() if the work fails and the page stays put.
export const startProgress = () => window.dispatchEvent(new Event("top-progress:start"))
export const stopProgress = () => window.dispatchEvent(new Event("top-progress:done"))
