import useProtocolData from "../hooks/useProtocolData"

function formatCurrency(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return "$0.00"
  return `$${numeric.toFixed(2)}`
}

function getHealthStatus(healthFactor) {
  if (healthFactor === "∞") {
    return { label: "Safe", color: "bg-emerald-500", value: 2 }
  }

  const hf = Number(healthFactor)
  if (hf > 1.5) return { label: "Safe", color: "bg-emerald-500", value: hf }
  if (hf >= 1.0) return { label: "Warning", color: "bg-amber-500", value: hf }
  return { label: "Liquidatable", color: "bg-rose-500", value: hf }
}

export default function Dashboard({ address }) {
  const { healthFactor, collateralValue, borrowValue, deposits, borrows, isLoading } =
    useProtocolData(address)

  const status = getHealthStatus(healthFactor)
  const netValue = Number(collateralValue) - Number(borrowValue)
  const gaugePercent = Math.min(100, Math.max(0, (Number(status.value) / 2) * 100 || 100))

  if (!address) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-slate-300">
        Connect your wallet to load dashboard metrics.
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/70 p-14">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-cyan-400" />
      </div>
    )
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Net Position</p>
        <h2 className="mt-2 text-4xl font-semibold text-cyan-300">{formatCurrency(netValue)}</h2>
        <p className="mt-2 text-sm text-slate-400">
          Collateral {formatCurrency(collateralValue)} - Borrow {formatCurrency(borrowValue)}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-medium text-slate-100">Health Factor</h3>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold text-slate-950 ${status.color}`}>
            {status.label}
          </span>
        </div>
        <p className="text-3xl font-semibold text-white">{healthFactor === "∞" ? "∞" : Number(healthFactor).toFixed(2)}</p>
        <div className="mt-4 h-3 w-full rounded-full bg-slate-800">
          <div
            className={`h-3 rounded-full transition-all ${status.color}`}
            style={{ width: `${gaugePercent}%` }}
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h3 className="mb-3 text-lg font-medium text-slate-100">Collateral Summary</h3>
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="pb-2">Token</th>
                <th className="pb-2">Deposited</th>
                <th className="pb-2 text-right">USD Value</th>
              </tr>
            </thead>
            <tbody>
              {deposits.map((item) => (
                <tr key={item.token} className="border-t border-slate-800">
                  <td className="py-2">{item.token}</td>
                  <td className="py-2">{Number(item.amount).toFixed(2)}</td>
                  <td className="py-2 text-right">{formatCurrency(item.usdValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h3 className="mb-3 text-lg font-medium text-slate-100">Borrow Summary</h3>
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="pb-2">Token</th>
                <th className="pb-2">Borrowed</th>
                <th className="pb-2 text-right">USD Value</th>
              </tr>
            </thead>
            <tbody>
              {borrows.map((item) => (
                <tr key={item.token} className="border-t border-slate-800">
                  <td className="py-2">{item.token}</td>
                  <td className="py-2">{Number(item.amount).toFixed(2)}</td>
                  <td className="py-2 text-right">{formatCurrency(item.usdValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
