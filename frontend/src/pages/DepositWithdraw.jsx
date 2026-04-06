import { useMemo, useState } from "react"
import useProtocolData from "../hooks/useProtocolData"
import useProtocolActions from "../hooks/useProtocolActions"
import { SUPPORTED_ASSETS } from "../constants/addresses"

function computeProjectedHealthFactor({ mode, collateralValue, borrowValue, amount }) {
  const currentCollateral = Number(collateralValue)
  const currentBorrow = Number(borrowValue)
  const delta = Number(amount || 0)

  if (currentBorrow <= 0) return "∞"

  const nextCollateral =
    mode === "deposit" ? currentCollateral + delta : Math.max(0, currentCollateral - delta)

  const projected = (nextCollateral * 0.75) / currentBorrow
  if (!Number.isFinite(projected) || projected > 1_000_000) return "∞"

  return projected.toFixed(2)
}

export default function DepositWithdraw({ address }) {
  const [mode, setMode] = useState("deposit")
  const [selectedAsset, setSelectedAsset] = useState(SUPPORTED_ASSETS[0].address)
  const [amount, setAmount] = useState("")
  const [demoMintAmount, setDemoMintAmount] = useState("1000")

  const { deposits, collateralValue, borrowValue } = useProtocolData(address)
  const { deposit, withdraw, mintDemoTokens, isTransacting } = useProtocolActions(address)

  const selectedDeposit = useMemo(
    () => deposits.find((item) => item.tokenAddress === selectedAsset),
    [deposits, selectedAsset],
  )

  const projectedHealthFactor = computeProjectedHealthFactor({
    mode,
    collateralValue,
    borrowValue,
    amount,
  })

  const onMax = () => {
    if (mode === "withdraw") {
      setAmount(String(Number(selectedDeposit?.amount || 0).toFixed(4)))
      return
    }

    setAmount("100")
  }

  const onSubmit = async () => {
    if (!amount || Number(amount) <= 0) return
    if (mode === "deposit") {
      await deposit(selectedAsset, amount)
      return
    }

    await withdraw(selectedAsset, amount)
  }

  const onMint = async () => {
    if (!demoMintAmount || Number(demoMintAmount) <= 0) return
    await mintDemoTokens(selectedAsset, demoMintAmount)
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
      <div className="mb-6 flex gap-2">
        <button
          type="button"
          onClick={() => setMode("deposit")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            mode === "deposit"
              ? "bg-cyan-400 text-slate-950"
              : "bg-slate-800 text-slate-300"
          }`}
        >
          Deposit
        </button>
        <button
          type="button"
          onClick={() => setMode("withdraw")}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            mode === "withdraw"
              ? "bg-cyan-400 text-slate-950"
              : "bg-slate-800 text-slate-300"
          }`}
        >
          Withdraw
        </button>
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

        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            step="0.0001"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200"
            placeholder="0.0"
          />
          <button
            type="button"
            onClick={onMax}
            className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200"
          >
            MAX
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:flex-row sm:items-center">
        <input
          type="number"
          min="0"
          step="0.0001"
          value={demoMintAmount}
          onChange={(event) => setDemoMintAmount(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200"
          placeholder="Demo mint amount"
        />
        <button
          type="button"
          onClick={onMint}
          disabled={!address || isTransacting}
          className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Mint Demo Tokens
        </button>
      </div>

      <div className="mt-4 space-y-1 text-sm text-slate-300">
        <p>
          Projected Health Factor: <span className="font-semibold text-white">{projectedHealthFactor}</span>
        </p>
        {mode === "withdraw" && projectedHealthFactor !== "∞" && Number(projectedHealthFactor) < 1 && (
          <p className="font-medium text-rose-400">Warning: this withdrawal may make the position liquidatable.</p>
        )}
      </div>

      <button
        type="button"
        disabled={!address || isTransacting}
        onClick={onSubmit}
        className="mt-5 w-full rounded-lg bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isTransacting ? "Submitting..." : mode === "deposit" ? "Deposit Collateral" : "Withdraw Collateral"}
      </button>
    </section>
  )
}
