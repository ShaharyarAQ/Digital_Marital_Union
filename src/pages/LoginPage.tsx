import ConnectCard from "../components/ConnectCard";
import AppNavbar from "../components/AppNavbar";

export default function LoginPage() {
    return (
        <div className="min-vh-100 bg-light">
            <AppNavbar />
            <div className="container py-5 d-flex justify-content-center">
                <ConnectCard />
            </div>
        </div>
    );
}