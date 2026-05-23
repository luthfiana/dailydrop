import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, formatUSDC } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "claim", type: "function", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "canClaim", type: "function", stateMutability: "view", inputs: [{ name: "who", type: "address" }], outputs: [{ name: "", type: "bool" }, { name: "nextAt", type: "uint256" }] },
  { name: "poolBalance", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "dailyAmount", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalClaims", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalDistributed", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "claimCount", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "claimerCount", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "getTopClaimers", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "addrs", type: "address[]" }, { name: "counts", type: "uint256[]" }] },
] as const;

const ACCENT = "#a3e635";

export default function App() {
  const { address } = useAccount();
  const [depositAmount, setDepositAmount] = useState("0.01");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [tab, setTab] = useState<"claim" | "stats" | "deposit">("claim");

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const { data: poolBalance, refetch: refetchPool } = useReadContract({ address: ADDR, abi: ABI, functionName: "poolBalance" });
  const { data: dailyAmount } = useReadContract({ address: ADDR, abi: ABI, functionName: "dailyAmount" });
  const { data: totalClaims } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalClaims" });
  const { data: totalDistributed } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDistributed" });
  const { data: claimerCount } = useReadContract({ address: ADDR, abi: ABI, functionName: "claimerCount" });
  const { data: canClaimData, refetch: refetchCan } = useReadContract({ address: ADDR, abi: ABI, functionName: "canClaim", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myCount } = useReadContract({ address: ADDR, abi: ABI, functionName: "claimCount", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: topClaimers } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTopClaimers", args: [BigInt(10)] });

  useEffect(() => { if (isSuccess) { refetchPool(); refetchCan(); setTxHash(undefined); } }, [isSuccess]);

  function doClaim() {
    writeContract({ address: ADDR, abi: ABI, functionName: "claim" }, { onSuccess: h => setTxHash(h) });
  }

  function doDeposit() {
    writeContract({ address: ADDR, abi: ABI, functionName: "deposit", value: parseEther(depositAmount) }, { onSuccess: h => setTxHash(h) });
  }

  const canClaim = (canClaimData as any)?.[0] ?? false;
  const nextAt = (canClaimData as any)?.[1] ?? BigInt(0);
  const topAddrs = (topClaimers as any)?.[0] ?? [];
  const topCounts = (topClaimers as any)?.[1] ?? [];
  const pool = poolBalance ?? BigInt(0);
  const daily = dailyAmount ?? BigInt(0);
  const canPay = pool >= daily;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 500, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>💧 DailyDrop</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>Free daily USDC on Arc</div>
          </div>
          <ConnectButton />
        </div>

        {/* Pool stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 20 }}>
          {[
            { label: "Pool", val: formatUSDC(pool) + " USDC" },
            { label: "Daily", val: formatUSDC(daily) + " USDC" },
            { label: "Claimers", val: claimerCount?.toString() ?? "0" },
          ].map(({ label, val }) => (
            <div key={label} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 8px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: ACCENT, marginTop: 2 }}>{val}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["claim", "stats", "deposit"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#94a3b8", fontWeight: 600, fontSize: 12, textTransform: "capitalize" }}>{t}</button>
          ))}
        </div>

        {tab === "claim" && (
          <div>
            {!address ? (
              <div style={{ textAlign: "center", background: "#1e293b", borderRadius: 16, padding: 40 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>💧</div>
                <div style={{ color: "#94a3b8", marginBottom: 16 }}>Connect wallet to claim your daily USDC</div>
                <ConnectButton />
              </div>
            ) : !canPay ? (
              <div style={{ textAlign: "center", background: "#1e293b", borderRadius: 16, padding: 32 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🏜️</div>
                <div style={{ color: "#94a3b8" }}>Pool is empty. Deposit to refill!</div>
              </div>
            ) : (
              <div style={{ background: "#1e293b", borderRadius: 16, padding: 32, textAlign: "center" }}>
                <div style={{ fontSize: 48, marginBottom: 8 }}>💧</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: ACCENT, marginBottom: 6 }}>{formatUSDC(daily)} USDC</div>
                <div style={{ fontSize: 13, color: "#64748b", marginBottom: 20 }}>Daily reward</div>
                {address && myCount !== undefined && (
                  <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>You've claimed {myCount.toString()} times</div>
                )}
                {canClaim ? (
                  <button onClick={doClaim} disabled={isPending} style={{ padding: "14px 40px", background: ACCENT, color: "#000", border: "none", borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: 16 }}>
                    {isPending ? "Claiming..." : isSuccess ? "✅ Claimed!" : "Claim Now"}
                  </button>
                ) : (
                  <div>
                    <div style={{ color: "#f97316", fontSize: 14, marginBottom: 6 }}>⏳ Already claimed today</div>
                    <div style={{ color: "#64748b", fontSize: 12 }}>
                      Next drop: {nextAt > 0 ? formatDistanceToNow(Number(nextAt) - Math.floor(Date.now() / 1000) + Math.floor(Date.now() / 1000)) : "soon"}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === "stats" && (
          <div>
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><div style={{ fontSize: 11, color: "#64748b" }}>Total claims</div><div style={{ fontSize: 18, fontWeight: 700, color: ACCENT }}>{totalClaims?.toString() ?? "0"}</div></div>
                <div><div style={{ fontSize: 11, color: "#64748b" }}>Total paid</div><div style={{ fontSize: 18, fontWeight: 700, color: "#4ade80" }}>{formatUSDC(totalDistributed ?? BigInt(0))}</div></div>
              </div>
            </div>
            <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Top claimers</div>
            {topAddrs.map((a: string, i: number) => (
              <div key={i} style={{ background: "#1e293b", borderRadius: 8, padding: "10px 14px", marginBottom: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: ACCENT, fontWeight: 700, fontSize: 13 }}>#{i + 1}</span>
                  <span style={{ color: "#94a3b8", fontSize: 13 }}>{a.slice(0, 6)}...{a.slice(-4)}</span>
                </div>
                <span style={{ color: ACCENT, fontWeight: 700 }}>{topCounts[i].toString()}x</span>
              </div>
            ))}
          </div>
        )}

        {tab === "deposit" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 16 }}>Help fund the daily drop pool so others can claim!</div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Amount (USDC)</div>
              <input value={depositAmount} onChange={e => setDepositAmount(e.target.value)} type="number" step="0.001" min="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
            </div>
            {!address ? (
              <div style={{ textAlign: "center", color: "#64748b" }}>Connect wallet to deposit</div>
            ) : (
              <button onClick={doDeposit} disabled={!depositAmount || isPending} style={{ width: "100%", padding: 12, background: depositAmount ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: depositAmount ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                {isPending ? "Depositing..." : isSuccess ? "✅ Deposited!" : `Deposit ${depositAmount} USDC to Pool`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
