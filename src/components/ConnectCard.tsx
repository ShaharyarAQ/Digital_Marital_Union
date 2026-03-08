import Fox from "../assets/fox.png";
import { useWallet } from "../context/WalletContext";

export default function ConnectCard() {
    const { connect } = useWallet();

    return (
        <div className="card shadow-lg border-0" style={{ borderRadius: 18, maxWidth: 420 }}>
            <div className="card-body p-4 text-center">
                <img src={Fox} style={{ width: 90 }} />
                <h4 className="mt-3 mb-2 fw-bold">Connect MetaMask</h4>
                <p className="text-secondary mb-4">
                    Connect your wallet to create or manage your on-chain union.
                </p>
                <button className="btn btn-warning w-100 fw-bold" onClick={connect}>
                    Connect Wallet
                </button>
                <div className="small text-secondary mt-3">
                    Tip: switch accounts using MetaMask — the app auto-updates.
                </div>
            </div>
        </div>
    );
}