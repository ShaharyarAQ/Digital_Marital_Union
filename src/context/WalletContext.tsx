import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";

type WalletState = {
    provider: ethers.BrowserProvider | null;
    signer: ethers.Signer | null;
    account: string | null;
    chainId: number | null;
    isConnected: boolean;
    connect: () => Promise<void>;
    disconnect: () => void;
};

const WalletContext = createContext<WalletState | null>(null);

declare global {
    interface Window {
        ethereum?: any;
    }
}

const TARGET_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID ?? 11155111);

export const WalletProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
    const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
    const [signer, setSigner] = useState<ethers.Signer | null>(null);
    const [account, setAccount] = useState<string | null>(null);
    const [chainId, setChainId] = useState<number | null>(null);

    const isConnected = !!account && !!provider && !!signer;

    const refresh = async (p: ethers.BrowserProvider) => {
        const net = await p.getNetwork();
        setChainId(Number(net.chainId));
        const s = await p.getSigner();
        setSigner(s);
        const addr = await s.getAddress();
        setAccount(addr);
    };

    const connect = async () => {
        if (!window.ethereum) throw new Error("MetaMask not installed");
        const p = new ethers.BrowserProvider(window.ethereum);
        await window.ethereum.request({ method: "eth_requestAccounts" });
        setProvider(p);
        await refresh(p);
    };

    const disconnect = () => {
        // MetaMask doesn’t support programmatic disconnect, so we just clear app state
        setProvider(null);
        setSigner(null);
        setAccount(null);
        setChainId(null);
    };

    useEffect(() => {
        if (!window.ethereum) return;

        const handleAccountsChanged = (accounts: string[]) => {
            setAccount(accounts?.[0] ?? null);
        };

        const handleChainChanged = () => {
            // safest: reload provider state
            window.location.reload();
        };

        window.ethereum.on("accountsChanged", handleAccountsChanged);
        window.ethereum.on("chainChanged", handleChainChanged);

        return () => {
            window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
            window.ethereum?.removeListener("chainChanged", handleChainChanged);
        };
    }, []);

    useEffect(() => {
        // Auto-detect already-connected wallet (nice UX)
        (async () => {
            if (!window.ethereum) return;
            const accounts: string[] = await window.ethereum.request({ method: "eth_accounts" });
            if (!accounts?.length) return;
            const p = new ethers.BrowserProvider(window.ethereum);
            setProvider(p);
            await refresh(p);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const value = useMemo(
        () => ({ provider, signer, account, chainId, isConnected, connect, disconnect }),
        [provider, signer, account, chainId, isConnected]
    );

    return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
};

export const useWallet = () => {
    const ctx = useContext(WalletContext);
    if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
    return ctx;
};

export const useIsWrongNetwork = () => {
    const { chainId } = useWallet();
    return chainId !== null && chainId !== TARGET_CHAIN_ID;
};

export const TARGET_CHAIN_ID_CONST = TARGET_CHAIN_ID;