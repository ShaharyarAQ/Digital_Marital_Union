import { useEffect, useState } from "react";
import { ethers } from "ethers";
import {
  decodeContractError,
  humanizeError,
  messageForMarriageError,
} from "../utils/errors";
import { formatSeconds } from "../utils/format";
import { useWallet } from "../context/WalletContext";

type Props = {
  marriage: ethers.Contract | null;
};

type TxState = "idle" | "pending" | "success" | "error";

export default function WithdrawalsCard({ marriage }: Props) {
  const { account } = useWallet();

  const [partnerA, setPartnerA] = useState("");
  const [partnerB, setPartnerB] = useState("");

  const [requestId, setRequestId] = useState<number | null>(null);
  const [to, setTo] = useState("");
  const [amountEth, setAmountEth] = useState("0");

  const [approvedByB, setApprovedByB] = useState(false);
  const [executed, setExecuted] = useState(false);

  const [timelockDuration, setTimelockDuration] = useState(0);
  const [unlockTime, setUnlockTime] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [txState, setTxState] = useState<TxState>("idle");
  const [msg, setMsg] = useState("");

  const isPartnerA =
    !!account && !!partnerA && account.toLowerCase() === partnerA.toLowerCase();

  const isPartnerB =
    !!account && !!partnerB && account.toLowerCase() === partnerB.toLowerCase();

  const activeRequestExists = requestId !== null && !executed;

  const refresh = async () => {
    if (!marriage) return;

    try {
      const a = await marriage.partnerA();
      const b = await marriage.partnerB();
      setPartnerA(a);
      setPartnerB(b);

      const duration: bigint = await marriage.TIMELOCK();
      setTimelockDuration(Number(duration));

      const nextId: bigint = await marriage.nextRequestId();

      if (nextId > 0n) {
        const id = Number(nextId - 1n);
        setRequestId(id);

        const r = await marriage.requests(id);
        setApprovedByB(!!r.approvedByB);
        setExecuted(!!r.executed);

        const remaining: bigint = await marriage.timeUntilExecutable(id);
        const remainingNum = Number(remaining);
        setSecondsLeft(remainingNum);

        if (remainingNum > 0) setUnlockTime(Date.now() + remainingNum * 1000);
        else setUnlockTime(0);
      } else {
        setRequestId(null);
        setApprovedByB(false);
        setExecuted(false);
        setSecondsLeft(0);
        setUnlockTime(0);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Force refresh on account switch / marriage change
  useEffect(() => {
    setMsg("");
    setTxState("idle");
    refresh();
  }, [marriage, account]);

  // Event listeners
  useEffect(() => {
    if (!marriage) return;

    const update = () => refresh();

    marriage.on("WithdrawalProposed", update);
    marriage.on("WithdrawalApproved", update);
    marriage.on("WithdrawalExecuted", update);

    return () => {
      marriage.off("WithdrawalProposed", update);
      marriage.off("WithdrawalApproved", update);
      marriage.off("WithdrawalExecuted", update);
    };
  }, [marriage]);

  // Countdown
  useEffect(() => {
    if (!unlockTime) return;

    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((unlockTime - Date.now()) / 1000));
      setSecondsLeft(diff);
    }, 1000);

    return () => clearInterval(interval);
  }, [unlockTime]);

  const progressPercent =
    timelockDuration > 0
      ? Math.min(
          100,
          Math.floor(((timelockDuration - secondsLeft) / timelockDuration) * 100)
        )
      : 0;

  const setNiceError = (e: any) => {
    if (!marriage) return setMsg(humanizeError(e));

    const decoded = decodeContractError(marriage, e);
    if (decoded) setMsg(messageForMarriageError(decoded.name, decoded.args));
    else setMsg(humanizeError(e));
  };

  const propose = async () => {
    if (!marriage) return;
    setMsg("");

    try {
      if (!ethers.isAddress(to)) {
        setTxState("error");
        setMsg("Recipient address invalid.");
        return;
      }

      const amountWei = ethers.parseEther(amountEth);

      setTxState("pending");
      const tx = await marriage.proposeWithdrawal(to, amountWei);
      await tx.wait();

      setTxState("success");
      setMsg("Withdrawal proposed");
      await refresh();
    } catch (e: any) {
      setTxState("error");
      setNiceError(e);
    }
  };

  const approve = async () => {
    if (!marriage || requestId === null) return;

    setMsg("");
    try {
      setTxState("pending");
      const tx = await marriage.approveWithdrawal(requestId);
      await tx.wait();

      setTxState("success");
      setMsg("Approved");
      await refresh();
    } catch (e: any) {
      setTxState("error");
      setNiceError(e);
    }
  };

  const execute = async () => {
    if (!marriage || requestId === null) return;

    setMsg("");
    try {
      setTxState("pending");
      const tx = await marriage.executeWithdrawal(requestId);
      await tx.wait();

      setTxState("success");
      setMsg("Executed");
      await refresh();
    } catch (e: any) {
      setTxState("error");
      setNiceError(e);
    }
  };

  return (
    <div className="card shadow-sm border-0">
      <div className="card-body">
        <h6 className="fw-bold mb-3">Withdrawals (2-of-2 + Timelock)</h6>

        {/* Partner A Form */}
        {isPartnerA && !activeRequestExists && (
          <>
            <div className="row g-2">
              <div className="col-7">
                <input
                  className="form-control"
                  placeholder="Recipient"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </div>
              <div className="col-5">
                <input
                  className="form-control"
                  placeholder="Amount ETH"
                  value={amountEth}
                  onChange={(e) => setAmountEth(e.target.value)}
                />
              </div>
            </div>

            <button
              className="btn btn-dark mt-2"
              disabled={txState === "pending"}
              onClick={propose}
            >
              Propose
            </button>
          </>
        )}

        {/* Partner B Approve (only when request exists & not approved yet) */}
        {isPartnerB && activeRequestExists && !approvedByB && (
          <button
            className="btn btn-primary mt-3"
            disabled={txState === "pending"}
            onClick={approve}
          >
            Approve
          </button>
        )}

        {/* Status + Timelock bar (should show right after proposal) */}
        {activeRequestExists && !executed && (
          <div className="mt-4">
            <div className="d-flex justify-content-between">
              <div>
                <b>Approved:</b> {approvedByB ? "Yes" : "No"}
              </div>
              <div className="text-secondary small">
                Request ID: {requestId}
              </div>
            </div>

            <div className="d-flex justify-content-between small mt-3">
              <span>Timelock</span>
              <span>{secondsLeft > 0 ? formatSeconds(secondsLeft) : "Ready"}</span>
            </div>

            <div className="progress mt-1" style={{ height: "10px" }}>
              <div
                className={`progress-bar ${
                  secondsLeft === 0
                    ? "bg-success"
                    : "bg-warning progress-bar-striped progress-bar-animated"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Execute only when approved + timelock finished */}
            {approvedByB && secondsLeft === 0 && (
              <button
                className="btn btn-success mt-3"
                disabled={txState === "pending"}
                onClick={execute}
              >
                Execute
              </button>
            )}
          </div>
        )}

        {msg && (
          <div
            className={`alert mt-3 ${
              txState === "success" ? "alert-success" : "alert-danger"
            }`}
          >
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}