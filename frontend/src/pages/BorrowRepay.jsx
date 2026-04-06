import { useMemo, useState } from "react"
import useProtocolData from "../hooks/useProtocolData"
import useProtocolActions from "../hooks/useProtocolActions"
import { SUPPORTED_ASSETS } from "../constants/addresses"

export default function BorrowRepay({ address }) {
  const [mode, setMode] = useState("borrow")
  const [selectedAsset, setSelectedAsset] = useState(SUPPORTED_ASSETS[0].address)
  const [amount, setAmount] = useState("")

  const { collateralValue, borrowValue } = useProtocolData(address)
  const { borrow, repay, isTransacting } = useProtocolActions(address)

  const maxBorrowable = useMemo(() => {
    const max = Number(collateralValue) * 0.75 - Number(borrowValue)
    return Math.max(0, max)
  }, [collateralValue, borrowValue])

  const capacityUsedPct = useMemo(() => {
    const cap = Number(collateralValue) * 0.75
    if (cap <= 0) return 0
    return Math.min(100, Math.max(0, (Number(borrowValue) / cap) * 100))
  }, [borrowValue, collateralValue])

  const onSubmit = async () => {
    if (!amount || Number(amount) <= 0) return
    if (mode === "borrow") {
      await borrow(selectedAsset, amount)
      return
    }

    await repay(selectedAsset, amount)
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
      <div className="mb-6 flex gap-2">
        <button
          type="button"
          onClick={() => setMode("borrow")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            mode === "borrow" ? "bg-amber-400 text-slate-950" : "bg-slate-800 text-slate-300"
          }`}
        >
          Borrow
        </button>
        <button
          type="button"
          onClick={() => setMode("repay")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            mode === "repay" ? "bg-amber-400 text-slate-950" : "bg-slate-800 text-slate-300"
          }`}
        >
          Repay
        </button>
      </div>

      <div className="mb-4 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
        <p className="text-xs uppercase tracking-widest text-slate-400">Max Borrowable Amount</p>
        <p className="mt-1 text-2xl font-semibold text-amber-300">{maxBorrowable.toFixed(2)}</p>
        <p className="mt-3 text-xs text-slate-400">Borrow Capacity Used: {capacityUsedPct.toFixed(1)}%</p>
        <div className="mt-2 h-2 rounded-full bg-slate-800">
          <div className="h-2 rounded-full bg-amber-400" style={{ width: `${capacityUsedPct}%` }} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <select
          value={selectedAsset}
          onChange={(event) => setSelectedAsset(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200"
        >
          {SUPPORTED_ASSETS.map((asset) => (
            <option key={asset.address} value={asset.address}>
              {asset.symbol}
            </option>
          ))}
        </select>

        <input
          type="number"
          min="0"
          step="0.0001"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200"
          placeholder="0.0"
        />
      </div>

      <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-sm text-slate-300">
        <p>
          Borrow APR: <span className="font-semibold text-white">8.50% (placeholder)</span>
        </p>
      </div>

      <button
        type="button"
        disabled={!address || isTransacting}
        onClick={onSubmit}
        className="mt-5 w-full rounded-lg bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isTransacting ? "Submitting..." : mode === "borrow" ? "Borrow Asset" : "Repay Debt"}
      </button>
    </section>
  )
}
