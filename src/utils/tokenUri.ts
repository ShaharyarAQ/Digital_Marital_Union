export function decodeBase64JsonTokenURI(tokenUri: string): any | null {
    // expected: data:application/json;base64,XXXX
    const prefix = "data:application/json;base64,";
    if (!tokenUri.startsWith(prefix)) return null;
    const b64 = tokenUri.slice(prefix.length);
    const jsonStr = atob(b64);
    return JSON.parse(jsonStr);
}