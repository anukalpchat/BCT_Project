import { useState } from "react"
import useContracts from "./hooks/useContracts"
import Dashboard from "./pages/Dashboard"
import DepositWithdraw from "./pages/DepositWithdraw"
import BorrowRepay from "./pages/BorrowRepay"
import LiquidationPanel from "./pages/LiquidationPanel"
import { TransactionHistory } from "./pages/TransactionHistory"

const TABS = ["Dashboard", "Deposit / Withdraw", "Borrow / Repay", "Liquidation", "Transaction History"]

function ActivePage({ tab, address }) {
  if (tab === "Dashboard") return <Dashboard address={address} />
  if (tab === "Deposit / Withdraw") return <DepositWithdraw address={address} />
  if (tab === "Borrow / Repay") return <BorrowRepay address={address} />
  if (tab === "Liquidation") return <LiquidationPanel address={address} />
  return <TransactionHistory />
}

export default function App() {
  const [activeTab, setActiveTab] = useState("Dashboard")
  const { address, connectWallet, isConnecting } = useContracts()

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#0e2038_0%,#05070f_55%,#02040b_100%)] px-4 py-8 text-slate-100 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-cyan-300">BCT Protocol</p>
              <h1 className="mt-2 text-3xl font-semibold text-white">Lending & Borrowing Console</h1>
            </div>
            <button
              type="button"
              onClick={connectWallet}
              disabled={isConnecting}
              className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isConnecting ? "Connecting..." : address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Connect Wallet"}
            </button>
          </div>
        </header>

        <nav className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                activeTab === tab
                  ? "bg-cyan-400 text-slate-950"
                  : "bg-slate-900/80 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>

        <ActivePage tab={activeTab} address={address} />
      </div>
    </main>
  )
}
