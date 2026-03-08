import { useEffect, useState } from "react";
import {
    useWallet,
    useIsWrongNetwork,
    TARGET_CHAIN_ID_CONST,
} from "../context/WalletContext";
import NetworkBadge from "./NetworkBadge";

export default function AppNavbar() {
    const { account, connect, disconnect, isConnected, provider } = useWallet();
    const wrongNet = useIsWrongNetwork();

    const [displayName, setDisplayName] = useState<string>("");

    useEffect(() => {
        const resolveName = async () => {
            if (!provider || !account) {
                setDisplayName("");
                return;
            }

            try {
                const ens = await provider.lookupAddress(account);
                if (ens) {
                    setDisplayName(ens);
                } else {
                    setDisplayName(account); // fallback to full address
                }
            } catch {
                setDisplayName(account);
            }
        };

        resolveName();
    }, [account, provider]);

    return (
        <nav className="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-secondary">
            <div className="container">
                <span className="navbar-brand fw-bold">
                    Digital Marital Trust
                </span>

                <div className="d-flex align-items-center gap-2">
                    <NetworkBadge />

                    {wrongNet && (
                        <span className="badge text-bg-warning">
                            Wrong network (need chainId {TARGET_CHAIN_ID_CONST})
                        </span>
                    )}

                    {isConnected ? (
                        <>
                            <span className="badge text-bg-secondary">
                                {displayName}
                            </span>

                            <button
                                className="btn btn-outline-light btn-sm"
                                onClick={disconnect}
                            >
                                Disconnect
                            </button>
                        </>
                    ) : (
                        <button
                            className="btn btn-warning btn-sm fw-bold"
                            onClick={connect}
                        >
                            Connect Wallet
                        </button>
                    )}
                </div>
            </div>
        </nav>
    );
}