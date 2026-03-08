import { useWallet } from "../context/WalletContext";

export default function NetworkBadge() {
    const { chainId } = useWallet();
    if (!chainId) return <span className="badge text-bg-secondary">No network</span>;
    return <span className="badge text-bg-info">chainId: {chainId}</span>;
}