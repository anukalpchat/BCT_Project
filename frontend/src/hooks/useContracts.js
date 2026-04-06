import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { ethers } from "ethers"
import {
  borrowingPoolABI,
  lendingPoolABI,
  liquidationManagerABI,
  priceOracleABI,
} from "../constants/abis"
import { CONTRACT_ADDRESSES } from "../constants/addresses"

const ContractsContext = createContext(null)
const HARDHAT_CHAIN_ID_HEX = "0x7a69"

async function ensureHardhatNetwork() {
  if (!window.ethereum) return false

  const currentChainId = await window.ethereum.request({ method: "eth_chainId" })
  if (currentChainId === HARDHAT_CHAIN_ID_HEX) return true

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: HARDHAT_CHAIN_ID_HEX }],
    })
    return true
  } catch (switchError) {
    if (switchError?.code !== 4902) {
      console.log("Failed to switch to Hardhat Local:", switchError)
      return false
    }

    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: HARDHAT_CHAIN_ID_HEX,
            chainName: "Hardhat Local",
            nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
            rpcUrls: ["http://127.0.0.1:8545"],
          },
        ],
      })
      return true
    } catch (addError) {
      console.log("Failed to add Hardhat Local network:", addError)
      return false
    }
  }
}

export function ContractsProvider({ children }) {
  const [address, setAddress] = useState("")
  const [signer, setSigner] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [chainId, setChainId] = useState("")

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      console.log("MetaMask not found")
      alert("MetaMask extension not found")
      return
    }

    setIsConnecting(true)
    try {
      const onHardhat = await ensureHardhatNetwork()
      if (!onHardhat) {
        alert("Please switch MetaMask to Hardhat Local (chain 31337)")
        return
      }

      const browserProvider = new ethers.BrowserProvider(window.ethereum)
      const accounts = await browserProvider.send("eth_requestAccounts", [])
      const walletSigner = await browserProvider.getSigner()
      const network = await browserProvider.getNetwork()

      setSigner(walletSigner)
      setAddress(accounts?.[0] ?? "")
      setChainId(`0x${network.chainId.toString(16)}`)
    } catch (error) {
      console.log("Wallet connection failed:", error)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  useEffect(() => {
    if (!window.ethereum) return

    const onChainChanged = (nextChainId) => {
      setChainId(nextChainId)
      setSigner(null)
    }

    const onAccountsChanged = (accounts) => {
      setAddress(accounts?.[0] ?? "")
      if (!accounts || accounts.length === 0) {
        setSigner(null)
      }
    }

    window.ethereum.on("chainChanged", onChainChanged)
    window.ethereum.on("accountsChanged", onAccountsChanged)

    return () => {
      window.ethereum.removeListener("chainChanged", onChainChanged)
      window.ethereum.removeListener("accountsChanged", onAccountsChanged)
    }
  }, [])

  const isCorrectNetwork = chainId === "" || chainId === HARDHAT_CHAIN_ID_HEX

  const lendingPool = useMemo(() => {
    if (!signer) return null
    return new ethers.Contract(CONTRACT_ADDRESSES.lendingPool, lendingPoolABI, signer)
  }, [signer])

  const borrowingPool = useMemo(() => {
    if (!signer) return null
    return new ethers.Contract(CONTRACT_ADDRESSES.borrowingPool, borrowingPoolABI, signer)
  }, [signer])

  const liquidationManager = useMemo(() => {
    if (!signer) return null
    return new ethers.Contract(
      CONTRACT_ADDRESSES.liquidationManager,
      liquidationManagerABI,
      signer,
    )
  }, [signer])

  const priceOracle = useMemo(() => {
    if (!signer) return null
    return new ethers.Contract(CONTRACT_ADDRESSES.priceOracle, priceOracleABI, signer)
  }, [signer])

  const value = useMemo(
    () => ({
      lendingPool,
      borrowingPool,
      liquidationManager,
      priceOracle,
      signer,
      address,
      chainId,
      isCorrectNetwork,
      ensureHardhatNetwork,
      connectWallet,
      isConnecting,
    }),
    [
      lendingPool,
      borrowingPool,
      liquidationManager,
      priceOracle,
      signer,
      address,
      chainId,
      isCorrectNetwork,
      connectWallet,
      isConnecting,
    ],
  )

  return createElement(ContractsContext.Provider, { value }, children)
}

export default function useContracts() {
  const context = useContext(ContractsContext)
  if (!context) {
    throw new Error("useContracts must be used inside a ContractsProvider")
  }

  return context
}
