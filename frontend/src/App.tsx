import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#60a5fa";

const ABI = [
  { name: "addAchievement", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "description", type: "string" }, { name: "badge", type: "string" }, { name: "points", type: "uint256" }], outputs: [] },
  { name: "award", type: "function", stateMutability: "nonpayable", inputs: [{ name: "recipient", type: "address" }, { name: "achievementId", type: "uint256" }, { name: "note", type: "string" }], outputs: [] },
  { name: "getAchievement", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "name", type: "string" }, { name: "description", type: "string" }, { name: "badge", type: "string" }, { name: "points", type: "uint256" }, { name: "totalAwarded", type: "uint256" }] }] },
  { name: "getAward", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "recipient", type: "address" }, { name: "achievementId", type: "uint256" }, { name: "note", type: "string" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getMyAwards", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalPoints", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "totalAchievements", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "totalAwards", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "admin", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

function AwardCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAward", args: [id] });
  const { data: ach } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAchievement", args: [(data as [string, bigint, string, bigint])?.[1] ?? 0n] });
  if (!data || !ach) return null;
  const [, achId, note] = data as [string, bigint, string, bigint];
  const [name, description, badge, points] = ach as [string, string, string, bigint, bigint];
  return (
    <div style={s.card}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <span style={{ fontSize: 36 }}>{badge}</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{name}</div>
          <div style={{ fontSize: 13, color: "#94a3b8" }}>{description}</div>
          <div style={{ fontSize: 12, color: ACCENT, marginTop: 4 }}>+{points.toString()} points</div>
          {note && <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>Note: {note}</div>}
        </div>
      </div>
    </div>
  );
}

function AchievementBadge({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAchievement", args: [id] });
  if (!data) return null;
  const [name, description, badge, points, awarded] = data as [string, string, string, bigint, bigint];
  return (
    <div style={{ ...s.card, textAlign: "center" as const, padding: 16 }}>
      <div style={{ fontSize: 40, marginBottom: 8 }}>{badge}</div>
      <div style={{ fontWeight: 700 }}>{name}</div>
      <div style={{ fontSize: 12, color: "#94a3b8", margin: "4px 0" }}>{description}</div>
      <div style={{ fontSize: 12, color: ACCENT }}>{points.toString()} pts • {awarded.toString()} awarded</div>
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"mine" | "browse" | "admin">("mine");
  const [achForm, setAchForm] = useState({ name: "", description: "", badge: "🏆", points: "100" });
  const [awardForm, setAwardForm] = useState({ recipient: "", achId: "0", note: "" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myAwards } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyAwards" });
  const { data: myPoints } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPoints", args: [address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: totalAch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalAchievements" });
  const { data: adminAddr } = useReadContract({ address: ADDR, abi: ABI, functionName: "admin" });
  const isAdmin = address?.toLowerCase() === (adminAddr as string)?.toLowerCase();
  const achIds = Array.from({ length: Number(totalAch ?? 0) }, (_, i) => BigInt(i));

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🏆 ArcAchieve</div><div style={{ fontSize: 13, color: "#64748b" }}>Earn on-chain achievements</div></div>
        <ConnectButton />
      </div>
      {isConnected && (
        <div style={{ ...s.card, background: "#0f172a", marginBottom: 24, display: "flex", gap: 24 }}>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Total Points</div><div style={{ fontSize: 28, fontWeight: 700, color: ACCENT }}>{myPoints?.toString() ?? 0}</div></div>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Badges Earned</div><div style={{ fontSize: 28, fontWeight: 700, color: "#fbbf24" }}>{(myAwards as bigint[])?.length ?? 0}</div></div>
        </div>
      )}
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to view achievements</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "mine")} onClick={() => setTab("mine")}>My Awards</button>
            <button style={s.tab(tab === "browse")} onClick={() => setTab("browse")}>All Achievements</button>
            {isAdmin && <button style={s.tab(tab === "admin")} onClick={() => setTab("admin")}>Admin</button>}
          </div>
          {tab === "mine" && <div>{(myAwards as bigint[])?.length ? (myAwards as bigint[]).map(id => <AwardCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No achievements yet</div>}</div>}
          {tab === "browse" && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 16 }}>{achIds.map(id => <AchievementBadge key={id.toString()} id={id} />)}</div>}
          {tab === "admin" && isAdmin && (
            <div>
              <div style={s.card}>
                <div style={{ fontWeight: 700, marginBottom: 16 }}>Add Achievement</div>
                <label style={s.label}>Name</label>
                <input style={s.input} value={achForm.name} onChange={e => setAchForm({ ...achForm, name: e.target.value })} placeholder="First Pledge" />
                <label style={s.label}>Description</label>
                <input style={s.input} value={achForm.description} onChange={e => setAchForm({ ...achForm, description: e.target.value })} placeholder="Made first pledge on ArcFinale" />
                <label style={s.label}>Badge Emoji</label>
                <input style={s.input} value={achForm.badge} onChange={e => setAchForm({ ...achForm, badge: e.target.value })} placeholder="🏆" />
                <label style={s.label}>Points</label>
                <input type="number" style={s.input} value={achForm.points} onChange={e => setAchForm({ ...achForm, points: e.target.value })} />
                <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "addAchievement", args: [achForm.name, achForm.description, achForm.badge, BigInt(achForm.points || "0")] })} disabled={isPending || confirming}>Add Achievement</button>
              </div>
              <div style={s.card}>
                <div style={{ fontWeight: 700, marginBottom: 16 }}>Award Achievement</div>
                <label style={s.label}>Recipient</label>
                <input style={s.input} value={awardForm.recipient} onChange={e => setAwardForm({ ...awardForm, recipient: e.target.value })} placeholder="0x..." />
                <label style={s.label}>Achievement ID</label>
                <input type="number" style={s.input} value={awardForm.achId} onChange={e => setAwardForm({ ...awardForm, achId: e.target.value })} />
                <label style={s.label}>Note</label>
                <input style={s.input} value={awardForm.note} onChange={e => setAwardForm({ ...awardForm, note: e.target.value })} placeholder="Why awarded?" />
                <button style={s.btn} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "award", args: [awardForm.recipient as `0x${string}`, BigInt(awardForm.achId || "0"), awardForm.note] })}>Award</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
