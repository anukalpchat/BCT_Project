import { useCallback, useEffect, useMemo, useState } from "react"
import { ethers } from "ethers"
import useContracts from "./useContracts"
import { SUPPORTED_ASSETS } from "../constants/addresses"

export default function useProtocolData(address, options = {}) {
  const { enablePolling = true } = options
  const { borrowingPool, lendingPool, priceOracle } = useContracts()

  const [healthFactor, setHealthFactor] = useState("0")
  const [collateralValue, setCollateralValue] = useState("0")
  const [borrowValue, setBorrowValue] = useState("0")
  const [deposits, setDeposits] = useState([])
  const [borrows, setBorrows] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  const hasContracts = useMemo(
    () => Boolean(address && borrowingPool && lendingPool && priceOracle),
    [address, borrowingPool, lendingPool, priceOracle],
  )

  const refetch = useCallback(async () => {
    if (!hasContracts) return

    setIsLoading(true)
    try {
      const [rawHealthFactor, rawCollateral, rawBorrow] = await Promise.all([
        borrowingPool.getHealthFactor(address),
        borrowingPool.getTotalCollateralValue(address),
        borrowingPool.getTotalBorrowValue(address),
      ])

      const nextHealthFactor =
        rawHealthFactor === ethers.MaxUint256
          ? "∞"
          : ethers.formatUnits(rawHealthFactor, 18)

      setHealthFactor(nextHealthFactor)
      setCollateralValue(ethers.formatUnits(rawCollateral, 18))
      setBorrowValue(ethers.formatUnits(rawBorrow, 18))

      const depositRows = await Promise.all(
        SUPPORTED_ASSETS.map(async (asset) => {
          const [rawAmount, rawPrice] = await Promise.all([
            lendingPool.getUserDeposit(address, asset.address),
            priceOracle.getPrice(asset.address),
          ])

          const amount = ethers.formatUnits(rawAmount, 18)
          const usdValue = ethers.formatUnits((rawAmount * rawPrice) / (10n ** 18n), 18)

          return {
            token: asset.symbol,
            tokenAddress: asset.address,
            amount,
            usdValue,
          }
        }),
      )

      const borrowRows = await Promise.all(
        SUPPORTED_ASSETS.map(async (asset) => {
          const [rawAmount, rawPrice] = await Promise.all([
            borrowingPool.borrows(address, asset.address),
            priceOracle.getPrice(asset.address),
          ])

          const amount = ethers.formatUnits(rawAmount, 18)
          const usdValue = ethers.formatUnits((rawAmount * rawPrice) / (10n ** 18n), 18)

          return {
            token: asset.symbol,
            tokenAddress: asset.address,
            amount,
            usdValue,
          }
        }),
      )

      setDeposits(depositRows)
      setBorrows(borrowRows)
    } catch (error) {
      console.log("Failed to fetch protocol data:", error)
    } finally {
      setIsLoading(false)
    }
  }, [address, borrowingPool, hasContracts, lendingPool, priceOracle])

  useEffect(() => {
    if (!hasContracts || !enablePolling) return

    refetch()
    const timer = setInterval(refetch, 15000)

    return () => clearInterval(timer)
  }, [hasContracts, enablePolling, refetch])

  return {
    healthFactor,
    collateralValue,
    borrowValue,
    deposits,
    borrows,
    isLoading,
    refetch,
  }
}
