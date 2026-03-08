import { useMemo, useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import factoryJson from "../abi/MarriageFactory.json";
import { decodeContractError, humanizeError, messageForFactoryError } from "../utils/errors";

const FACTORY_ADDRESS = import.meta.env.VITE_FACTORY_ADDRESS as string;

type TxState = "idle" | "pending" | "success" | "error";

export default function StartUnionForm() {
    const { signer, account } = useWallet();
    const [partnerB, setPartnerB] = useState("");
    const [nameA, setNameA] = useState("");
    const [nameB, setNameB] = useState("");
    const [depositEth, setDepositEth] = useState<string>("0");
    const [txState, setTxState] = useState<TxState>("idle");
    const [message, setMessage] = useState<string>("");

    const factory = useMemo(() => {
        if (!signer) return null;
        return new ethers.Contract(FACTORY_ADDRESS, (factoryJson as any).abi, signer);
    }, [signer]);

    const onCreate = async () => {
        if (!factory) return;
        setMessage("");

        try {
            if (!ethers.isAddress(partnerB)) {
                setTxState("error");
                setMessage("Partner B address is invalid.");
                return;
            }

            if (partnerB.toLowerCase() === account?.toLowerCase()) {
                setTxState("error");
                setMessage("You cannot marry yourself.");
                return;
            }

            const value = depositEth && Number(depositEth) > 0 ? ethers.parseEther(depositEth) : 0n;

            setTxState("pending");
            const tx = await factory.createMarriage(partnerB, nameA, nameB, { value });
            await tx.wait();

            setTxState("success");
            setMessage("Union created successfully");
            setPartnerB("");
            setDepositEth("0");
            setNameA("");
            setNameB("");
        } catch (e: any) {
            setTxState("error");
            if (factory) {
                const decoded = decodeContractError(factory, e);
                if (decoded) {
                    setMessage(messageForFactoryError(decoded.name));
                    return;
                }
            }

            setMessage(humanizeError(e));
            console.error(e);
        }
    };

    return (
        <div className="card shadow-sm border-0">
            <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Start a Union</h5>

                <label className="form-label">Partner B Address</label>
                <input
                    className="form-control mb-3"
                    placeholder="0x..."
                    value={partnerB}
                    onChange={(e) => setPartnerB(e.target.value)}
                />

                <div className="row g-2">
                    <div className="col-6">
                        <label className="form-label">Partner A Name</label>
                        <input className="form-control" placeholder='Enter here' value={nameA} onChange={(e) => setNameA(e.target.value)} />
                    </div>
                    <div className="col-6">
                        <label className="form-label">Partner B Name</label>
                        <input className="form-control" placeholder='Enter here' value={nameB} onChange={(e) => setNameB(e.target.value)} />
                    </div>
                </div>

                <label className="form-label mt-3">Initial Deposit (ETH)</label>
                <input
                    className="form-control"
                    type="number"
                    value={depositEth}
                    onChange={(e) => setDepositEth(e.target.value)}
                    placeholder="0"
                />

                <button
                    className="btn btn-dark w-100 mt-3"
                    onClick={onCreate}
                    disabled={txState === "pending" || !factory}
                >
                    {txState === "pending" ? "Creating..." : "Create Marriage"}
                </button>

                {message && (
                    <div className={`alert mt-3 ${txState === "success" ? "alert-success" : "alert-danger"}`}>
                        {message}
                    </div>
                )}

                <div className="small text-secondary mt-2">
                    Note: For testing timelock is set to 30 seconds; requirement was 48 hours it is commented in the contract.
                </div>
            </div>
        </div>
    );
}