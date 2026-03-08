export const shorten = (addr: string) => addr.slice(0, 6) + "..." + addr.slice(-4);

export const formatSeconds = (s: number) => {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}m ${r}s` : `${r}s`;
};