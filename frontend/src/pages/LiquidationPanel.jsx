import { useEffect, useState } from "react"
import { ethers } from "ethers"
import useContracts from "../hooks/useContracts"
import useProtocolActions from "../hooks/useProtocolActions"
import { SUPPORTED_ASSETS } from "../constants/addresses"

export default function LiquidationPanel({ address }) {
  const { borrowingPool, priceOracle } = useContracts()
  const { liquidate, isTransacting } = useProtocolActions(address)

  const [targetAddress, setTargetAddress] = useState("")
  const [targetHealthFactor, setTargetHealthFactor] = useState("")
  const [debtToken, setDebtToken] = useState(SUPPORTED_ASSETS[0].address)
  const [collateralToken, setCollateralToken] = useState(SUPPORTED_ASSETS[1].address)
  const [repayAmount, setRepayAmount] = useState("")

  const isLiquidatable =
    targetHealthFactor !== "" && targetHealthFactor !== "∞" && Number(targetHealthFactor) < 1

  const checkHealth = async () => {
    if (!borrowingPool || !targetAddress) return

    try {
      const rawHealth = await borrowingPool.getHealthFactor(targetAddress)
      if (rawHealth === ethers.MaxUint256) {
        setTargetHealthFactor("∞")
        return
      }

      setTargetHealthFactor(ethers.formatUnits(rawHealth, 18))
    } catch (error) {
      console.log("Failed to check borrower health:", error)
      alert("Could not evaluate borrower health")
    }
  }

  const estimateSeizedCollateral = async () => {
    if (!priceOracle || !repayAmount || Number(repayAmount) <= 0) return "0.00"

    try {
      const [debtPrice, collateralPrice] = await Promise.all([
        priceOracle.getPrice(debtToken),
        priceOracle.getPrice(collateralToken),
      ])

      const repayScaled = ethers.parseUnits(repayAmount, 18)
      const seized = (repayScaled * debtPrice * 105n) / (collateralPrice * 100n)
      return Number(ethers.formatUnits(seized, 18)).toFixed(4)
    } catch (error) {
      console.log("Failed to estimate collateral seize amount:", error)
      return "0.00"
    }
  }

  const onLiquidate = async () => {
    if (!isLiquidatable) return
    await liquidate(targetAddress, debtToken, collateralToken, repayAmount)
  }

  return (
    <section className="rounded-2xl border border-rose-700/40 bg-gradient-to-br from-slate-950 via-rose-950/30 to-slate-950 p-6">
      <h2 className="text-xl font-semibold text-rose-200">Liquidation Desk</h2>
      <p className="mt-1 text-sm text-rose-200/70">Evaluate a borrower and execute liquidation when HF falls below 1.0.</p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={targetAddress}
          onChange={(event) => setTargetAddress(event.target.value.trim())}
          placeholder="Target Borrower Address"
          className="w-full rounded-lg border border-rose-900 bg-slate-950 px-3 py-2 text-slate-100"
        />
        <button
          type="button"
          onClick={checkHealth}
          className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Check Health
        </button>
      </div>

      {targetHealthFactor !== "" && (
        <p className="mt-3 text-sm text-rose-100">
          Borrower Health Factor: <span className="font-semibold">{targetHealthFactor === "∞" ? "∞" : Number(targetHealthFactor).toFixed(2)}</span>
        </p>
      )}

      {isLiquidatable && (
        <div className="mt-5 space-y-4 rounded-xl border border-rose-800/50 bg-slate-950/70 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={debtToken}
              onChange={(event) => setDebtToken(event.target.value)}
              className="rounded-lg border border-rose-900 bg-slate-950 px-3 py-2 text-slate-100"
            >
              {SUPPORTED_ASSETS.map((asset) => (
                <option key={`debt-${asset.address}`} value={asset.address}>
                  {asset.symbol}
                </option>
              ))}
            </select>

            <select
              value={collateralToken}
              onChange={(event) => setCollateralToken(event.target.value)}
              className="rounded-lg border border-rose-900 bg-slate-950 px-3 py-2 text-slate-100"
            >
              {SUPPORTED_ASSETS.map((asset) => (
                <option key={`collateral-${asset.address}`} value={asset.address}>
                  {asset.symbol}
                </option>
              ))}
            </select>
          </div>

          <input
            type="number"
            min="0"
            step="0.0001"
            value={repayAmount}
            onChange={(event) => setRepayAmount(event.target.value)}
            placeholder="Repay Amount"
            className="w-full rounded-lg border border-rose-900 bg-slate-950 px-3 py-2 text-slate-100"
          />

          <p className="text-sm text-rose-100">
            Expected Collateral Seized: <EstimateValue estimateSeizedCollateral={estimateSeizedCollateral} />
          </p>

          <button
            type="button"
            disabled={!address || isTransacting}
            onClick={onLiquidate}
            className="w-full rounded-lg bg-rose-500 px-4 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isTransacting ? "Executing..." : "Execute Liquidation"}
          </button>
        </div>
      )}
    </section>
  )
}

function EstimateValue({ estimateSeizedCollateral }) {
  const [estimated, setEstimated] = useState("0.00")

  useEffect(() => {
    let mounted = true
    estimateSeizedCollateral().then((value) => {
      if (mounted) setEstimated(value)
    })

    return () => {
      mounted = false
    }
  }, [estimateSeizedCollateral])

  return <span className="font-semibold">{estimated}</span>
}
