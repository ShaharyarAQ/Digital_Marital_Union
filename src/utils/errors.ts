import { ethers } from "ethers";

export function humanizeError(e: any): string {
    // MetaMask user rejected
    if (e?.code === 4001) return "User rejected the transaction in MetaMask.";

    // Ethers v6 often provides shortMessage
    if (typeof e?.shortMessage === "string" && e.shortMessage.length) {
        return e.shortMessage;
    }
    if (typeof e?.reason === "string" && e.reason.length) {
        return e.reason;
    }

    return "Transaction failed. Check console for details.";
}

export function decodeContractError(
    contract: ethers.Contract,
    e: any
): { name: string; args: any[] } | null {
    // ethers v6 may place revert data in different fields
    const data =
        e?.data ??
        e?.error?.data ??
        e?.info?.error?.data ??
        e?.receipt?.revertReason;

    if (!data) return null;

    try {
        const decoded: any = contract.interface.parseError(data);
        return { name: decoded.name, args: decoded.args as any[] };
    } catch {
        return null;
    }
}

export function messageForMarriageError(name: string, args: any[] = []): string {
    switch (name) {
        case "NotPartnerA":
            return "Only Partner A can propose a withdrawal.";
        case "NotPartnerB":
            return "Only Partner B can approve a withdrawal.";
        case "NotApprovedYet":
            return "Partner B has not approved this withdrawal yet.";
        case "AlreadyApproved":
            return "This withdrawal is already approved.";
        case "AlreadyExecuted":
            return "This withdrawal was already executed.";
        case "NoPendingRequest":
            return "This withdrawal request does not exist.";
        case "InvalidAmount":
            return "Invalid amount.";
        case "InvalidRecipient":
            return "Invalid address.";
        case "InsufficientBalance":
            return "Contract balance is insufficient for this withdrawal.";
        case "TimelockNotExpired": {
            const unlock = args?.[0];
            return unlock
                ? `Timelock not expired. Unlock time (unix): ${unlock.toString()}`
                : "Timelock not expired.";
        }
        default:
            return `Transaction reverted: ${name}`;
    }
}

export function messageForFactoryError(name: string): string {
    switch (name) {
        case "InvalidPartner":
            return "Invalid partner address.";
        case "SamePartner":
            return "You cannot marry yourself.";
        case "NotParticipant":
            return "You are not a participant in this marriage.";
        default:
            return `Transaction reverted: ${name}`;
    }
}