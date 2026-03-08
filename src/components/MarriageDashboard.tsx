import { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import factoryJson from "../abi/MarriageFactory.json";
import marriageJson from "../abi/MarriageContract.json";
import ringJson from "../abi/DigitalRing.json";
import RingCard from "./RingCard";
import WithdrawalsCard from "./WithdrawalsCard";
import { shorten } from "../utils/format";

const FACTORY_ADDRESS = import.meta.env.VITE_FACTORY_ADDRESS as string;

export default function MarriageDashboard() {
    const { provider, signer, account } = useWallet();

    const [marriages, setMarriages] = useState<string[]>([]);
    const [selectedMarriage, setSelectedMarriage] = useState<string | null>(null);
    const [marriageBalanceEth, setMarriageBalanceEth] = useState<string>("0.0000");
    const [ringAddr, setRingAddr] = useState<string | null>(null);
    const [ringTokenId, setRingTokenId] = useState<number | null>(null);

    // Factory contract
    const factory = useMemo(() => {
        if (!signer) return null;
        return new ethers.Contract(
            FACTORY_ADDRESS,
            (factoryJson as any).abi,
            signer
        );
    }, [signer]);

    // Selected marriage contract
    const marriage = useMemo(() => {
        if (!signer || !selectedMarriage) return null;
        return new ethers.Contract(
            selectedMarriage,
            (marriageJson as any).abi,
            signer
        );
    }, [signer, selectedMarriage]);

    // Ring contract
    const ring = useMemo(() => {
        if (!signer || !ringAddr) return null;
        return new ethers.Contract(
            ringAddr,
            (ringJson as any).abi,
            signer
        );
    }, [signer, ringAddr]);

    // Fetch marriages
    const fetchMarriages = async () => {
        if (!factory || !account) return;

        const list: string[] = await factory.getMarriagesOf(account);
        setMarriages(list);

        // Do NOT auto select
        setSelectedMarriage(null);
    };

    useEffect(() => {
        fetchMarriages();
    }, [factory, account]);

    // Listen for new marriages
    useEffect(() => {
        if (!factory || !account) return;

        const handleMarriageCreated = async (
            creator: string,
            partnerB: string
        ) => {
            if (
                creator.toLowerCase() === account.toLowerCase() ||
                partnerB.toLowerCase() === account.toLowerCase()
            ) {
                await fetchMarriages();
            }
        };

        factory.on("MarriageCreated", handleMarriageCreated);

        return () => {
            factory.off("MarriageCreated", handleMarriageCreated);
        };
    }, [factory, account]);

    // Get ring address once
    useEffect(() => {
        (async () => {
            if (!factory) return;
            const r = await factory.ring();
            setRingAddr(r);
        })();
    }, [factory]);

    // Balance polling
    useEffect(() => {
        if (!provider || !selectedMarriage) return;

        let alive = true;

        const tick = async () => {
            const bal = await provider.getBalance(selectedMarriage);
            if (!alive) return;
            setMarriageBalanceEth(
                Number(ethers.formatEther(bal)).toFixed(4)
            );
        };

        tick();
        const interval = setInterval(tick, 2500);

        return () => {
            alive = false;
            clearInterval(interval);
        };
    }, [provider, selectedMarriage]);

    // Simple tokenId logic (index-based)
    useEffect(() => {
        if (!marriages.length || !selectedMarriage) {
            setRingTokenId(null);
            return;
        }

        const index = marriages.indexOf(selectedMarriage);
        if (index >= 0) {
            setRingTokenId(index);
        }
    }, [marriages, selectedMarriage]);

    return (
        <div className="card shadow-sm border-0">
            <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Marriage Dashboard</h5>

                {marriages.length === 0 ? (
                    <div className="alert alert-info mb-0">
                        No marriages found for{" "}
                        <b>{account ? shorten(account) : ""}</b>. Create one
                        from the left panel.
                    </div>
                ) : (
                    <>
                        {/* Marriage Selector */}
                        <div className="mb-3">
                            <label className="form-label">
                                Select Marriage ({marriages.length} registered)
                            </label>

                            <select
                                className="form-select"
                                value={selectedMarriage ?? ""}
                                onChange={(e) =>
                                    setSelectedMarriage(e.target.value)
                                }
                            >
                                <option value="" disabled>
                                    Choose a marriage...
                                </option>

                                {marriages.map((m, i) => (
                                    <option key={m} value={m}>
                                        Marriage #{i + 1} — {shorten(m)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Marriage Details */}
                        {selectedMarriage && (
                            <>
                                <div className="mb-2">
                                    <div className="text-secondary small">
                                        Marriage Contract
                                    </div>
                                    <div className="fw-semibold">
                                        {selectedMarriage}
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <div className="text-secondary small">
                                        Balance
                                    </div>
                                    <div className="fs-4 fw-bold">
                                        {marriageBalanceEth} ETH
                                    </div>
                                </div>

                                <div className="row g-3">
                                    <div className="col-12">
                                        <RingCard
                                            ring={ring}
                                            ringAddress={ringAddr}
                                            tokenId={ringTokenId}
                                        />
                                    </div>

                                    <div className="col-12">
                                        <WithdrawalsCard
                                            key={account}
                                            marriage={marriage}
                                        />
                                    </div>
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}