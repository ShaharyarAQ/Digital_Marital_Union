import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { decodeBase64JsonTokenURI } from "../utils/tokenUri";

type Props = {
    ring: ethers.Contract | null;
    ringAddress: string | null;
    tokenId: number | null;
};

export default function RingCard({ ring, ringAddress, tokenId }: Props) {
    const [meta, setMeta] = useState<any | null>(null);
    const [error, setError] = useState<string>("");

    useEffect(() => {
        (async () => {
            setError("");
            setMeta(null);

            if (!ring || tokenId === null) return;

            try {
                const uri: string = await ring.tokenURI(tokenId);
                const decoded = decodeBase64JsonTokenURI(uri);
                setMeta(decoded);
            } catch (e: any) {
                setError("Could not load ring metadata (token may not exist for this account yet).");
            }
        })();
    }, [ring, tokenId]);

    return (
        <div className="card border-0 bg-white shadow-sm">
            <div className="card-body">
                <div className="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 className="fw-bold mb-1">Digital Ring (SBT)</h6>
                        <div className="text-secondary small">
                            Contract: {ringAddress ?? "—"} | TokenId: {tokenId ?? "—"}
                        </div>
                    </div>
                </div>

                {error && <div className="alert alert-warning mt-3 mb-0">{error}</div>}

                {meta && (
                    <div className="mt-3">
                        <div className="row g-3">
                            <div className="col-12 col-md-5">
                                {typeof meta.image === "string" ? (
                                    <div className="border rounded p-2 bg-light">
                                        {/* data:image/svg+xml;base64,... will render as img */}
                                        <img src={meta.image} className="img-fluid" />
                                    </div>
                                ) : (
                                    <div className="text-secondary">No image</div>
                                )}
                            </div>

                            <div className="col-12 col-md-7">
                                <div className="fw-semibold">{meta.name}</div>
                                <div className="text-secondary small mb-2">{meta.description}</div>

                                <div className="small">
                                    <div className="fw-semibold mb-1">Attributes</div>
                                    <ul className="mb-0">
                                        {(meta.attributes ?? []).map((a: any, idx: number) => (
                                            <li key={idx}>
                                                <span className="text-secondary">{a.trait_type}:</span>{" "}
                                                <span className="fw-semibold">{a.value}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}