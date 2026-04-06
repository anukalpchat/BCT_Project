import { useMemo, useState } from "react"
import { ethers } from "ethers"
import useContracts from "./useContracts"
import useProtocolData from "./useProtocolData"
import { CONTRACT_ADDRESSES } from "../constants/addresses"
import { erc20ABI } from "../constants/abis"

export default function useProtocolActions(address) {
  const { signer, lendingPool, borrowingPool, liquidationManager, ensureHardhatNetwork } = useContracts()
  const { refetch } = useProtocolData(address, { enablePolling: false })
  const [isTransacting, setIsTransacting] = useState(false)

  const canTransact = useMemo(
    () => Boolean(signer && address && lendingPool && borrowingPool && liquidationManager),
    [signer, address, lendingPool, borrowingPool, liquidationManager],
  )

  const deposit = async (tokenAddress, amount) => {
    if (!canTransact) return

    setIsTransacting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Switch MetaMask to Hardhat Local first")
        return
      }

      const parsedAmount = ethers.parseUnits(amount, 18)
      const erc20 = new ethers.Contract(tokenAddress, erc20ABI, signer)

      const approvalTx = await erc20.approve(CONTRACT_ADDRESSES.lendingPool, parsedAmount)
      await approvalTx.wait()

      const tx = await lendingPool.deposit(tokenAddress, parsedAmount)
      await tx.wait()
      await refetch()
    } catch (error) {
      console.log("Deposit failed:", error)
      alert("Deposit transaction failed")
    } finally {
      setIsTransacting(false)
    }
  }

  const withdraw = async (tokenAddress, amount) => {
    if (!canTransact) return

    setIsTransacting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Switch MetaMask to Hardhat Local first")
        return
      }

      const parsedAmount = ethers.parseUnits(amount, 18)
      const tx = await lendingPool.withdraw(tokenAddress, parsedAmount)
      await tx.wait()
      await refetch()
    } catch (error) {
      console.log("Withdraw failed:", error)
      alert("Withdraw transaction failed")
    } finally {
      setIsTransacting(false)
    }
  }

  const borrow = async (tokenAddress, amount) => {
    if (!canTransact) return

    setIsTransacting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Switch MetaMask to Hardhat Local first")
        return
      }

      const parsedAmount = ethers.parseUnits(amount, 18)
      const tx = await borrowingPool.borrow(tokenAddress, parsedAmount)
      await tx.wait()
      await refetch()
    } catch (error) {
      console.log("Borrow failed:", error)
      alert("Borrow transaction failed")
    } finally {
      setIsTransacting(false)
    }
  }

  const repay = async (tokenAddress, amount) => {
    if (!canTransact) return

    setIsTransacting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Switch MetaMask to Hardhat Local first")
        return
      }

      const parsedAmount = ethers.parseUnits(amount, 18)
      const erc20 = new ethers.Contract(tokenAddress, erc20ABI, signer)

      const approvalTx = await erc20.approve(CONTRACT_ADDRESSES.borrowingPool, parsedAmount)
      await approvalTx.wait()

      const tx = await borrowingPool.repay(tokenAddress, parsedAmount)
      await tx.wait()
      await refetch()
    } catch (error) {
      console.log("Repay failed:", error)
      alert("Repay transaction failed")
    } finally {
      setIsTransacting(false)
    }
  }

  const liquidate = async (borrower, debtToken, collateralToken, amount) => {
    if (!canTransact) return

    setIsTransacting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Switch MetaMask to Hardhat Local first")
        return
      }

      const parsedAmount = ethers.parseUnits(amount, 18)
      const erc20 = new ethers.Contract(debtToken, erc20ABI, signer)

      const approvalTx = await erc20.approve(
        CONTRACT_ADDRESSES.liquidationManager,
        parsedAmount,
      )
      await approvalTx.wait()

      const tx = await liquidationManager.liquidate(
        borrower,
        debtToken,
        collateralToken,
        parsedAmount,
      )
      await tx.wait()
      await refetch()
    } catch (error) {
      console.log("Liquidation failed:", error)
      alert("Liquidation transaction failed")
    } finally {
      setIsTransacting(false)
    }
  }

  const mintDemoTokens = async (tokenAddress, amount) => {
    if (!signer || !address) return

    setIsTransacting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Switch MetaMask to Hardhat Local first")
        return
      }

      const parsedAmount = ethers.parseUnits(amount, 18)
      const mintableToken = new ethers.Contract(tokenAddress, [...erc20ABI, "function mint(address to, uint256 amount)"], signer)
      const tx = await mintableToken.mint(address, parsedAmount)
      await tx.wait()
      await refetch()
    } catch (error) {
      console.log("Mint failed:", error)
      alert("Demo token mint failed")
    } finally {
      setIsTransacting(false)
    }
  }

  return {
    deposit,
    withdraw,
    borrow,
    repay,
    liquidate,
    mintDemoTokens,
    isTransacting,
  }
}
