import AppNavbar from "../components/AppNavbar";
import StartUnionForm from "../components/StartUnionForm";
import MarriageDashboard from "../components/MarriageDashboard";
import { useWallet } from "../context/WalletContext";

export default function DashboardPage() {
    const { isConnected } = useWallet();

    return (
        <div className="min-vh-100 bg-light">
            <AppNavbar />
            <div className="container py-4">
                {!isConnected ? (
                    <div className="alert alert-warning">
                        Please connect your wallet to use the App.
                    </div>
                ) : (
                    <div className="row g-4">
                        <div className="col-12 col-lg-5">
                            <StartUnionForm />
                        </div>
                        <div className="col-12 col-lg-7">
                            <MarriageDashboard />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}