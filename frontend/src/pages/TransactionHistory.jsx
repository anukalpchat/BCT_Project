import { useEffect, useState, useCallback } from 'react'
import { ethers } from 'ethers'
import useContracts from '../hooks/useContracts'
import { CONTRACT_ADDRESSES, SUPPORTED_ASSETS } from '../constants/addresses'

export function TransactionHistory() {
  const { signer } = useContracts()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('all') // all, deposit, withdraw, borrow, repay

  // Format token symbol from address
  const getTokenSymbol = (tokenAddress) => {
    const asset = SUPPORTED_ASSETS.find(a => a.address.toLowerCase() === tokenAddress.toLowerCase())
    return asset?.symbol || tokenAddress.slice(0, 8) + '...'
  }

  // Fetch all past events
  const fetchEvents = useCallback(async () => {
    if (!signer) return

    setLoading(true)
    try {
      const userAddress = await signer.getAddress()
      const allTransactions = []

      // Get LendingPool contract instance
      const lendingPoolABI = [
        'event Deposited(address indexed user, address indexed token, uint256 amount)',
        'event Withdrawn(address indexed user, address indexed token, uint256 amount)'
      ]
      const lendingPoolContract = new ethers.Contract(
        CONTRACT_ADDRESSES.lendingPool,
        lendingPoolABI,
        signer.provider
      )

      // Get BorrowingPool contract instance
      const borrowingPoolABI = [
        'event Borrowed(address indexed user, address indexed token, uint256 amount)',
        'event Repaid(address indexed user, address indexed token, uint256 amount)'
      ]
      const borrowingPoolContract = new ethers.Contract(
        CONTRACT_ADDRESSES.borrowingPool,
        borrowingPoolABI,
        signer.provider
      )

      // Fetch past events (from 100 blocks ago up to current)
      const currentBlock = await signer.provider.getBlockNumber()
      const fromBlock = Math.max(0, currentBlock - 5000) // Limit to last 5000 blocks

      // Deposit events
      const depositEvents = await lendingPoolContract.queryFilter(
        lendingPoolContract.filters.Deposited(userAddress),
        fromBlock,
        'latest'
      )

      for (const event of depositEvents) {
        const block = await signer.provider.getBlock(event.blockNumber)
        allTransactions.push({
          type: 'Deposit',
          token: event.args.token,
          amount: event.args.amount,
          timestamp: new Date(block.timestamp * 1000),
          txHash: event.transactionHash,
          blockNumber: event.blockNumber
        })
      }

      // Withdraw events
      const withdrawEvents = await lendingPoolContract.queryFilter(
        lendingPoolContract.filters.Withdrawn(userAddress),
        fromBlock,
        'latest'
      )

      for (const event of withdrawEvents) {
        const block = await signer.provider.getBlock(event.blockNumber)
        allTransactions.push({
          type: 'Withdraw',
          token: event.args.token,
          amount: event.args.amount,
          timestamp: new Date(block.timestamp * 1000),
          txHash: event.transactionHash,
          blockNumber: event.blockNumber
        })
      }

      // Borrow events
      const borrowEvents = await borrowingPoolContract.queryFilter(
        borrowingPoolContract.filters.Borrowed(userAddress),
        fromBlock,
        'latest'
      )

      for (const event of borrowEvents) {
        const block = await signer.provider.getBlock(event.blockNumber)
        allTransactions.push({
          type: 'Borrow',
          token: event.args.token,
          amount: event.args.amount,
          timestamp: new Date(block.timestamp * 1000),
          txHash: event.transactionHash,
          blockNumber: event.blockNumber
        })
      }

      // Repay events
      const repayEvents = await borrowingPoolContract.queryFilter(
        borrowingPoolContract.filters.Repaid(userAddress),
        fromBlock,
        'latest'
      )

      for (const event of repayEvents) {
        const block = await signer.provider.getBlock(event.blockNumber)
        allTransactions.push({
          type: 'Repay',
          token: event.args.token,
          amount: event.args.amount,
          timestamp: new Date(block.timestamp * 1000),
          txHash: event.transactionHash,
          blockNumber: event.blockNumber
        })
      }

      // Sort by block number descending (newest first)
      allTransactions.sort((a, b) => b.blockNumber - a.blockNumber)
      setTransactions(allTransactions)
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }, [signer])

  // Listen for new events
  useEffect(() => {
    if (!signer) return

    const setupListeners = async () => {
      const userAddress = await signer.getAddress()

      const lendingPoolABI = [
        'event Deposited(address indexed user, address indexed token, uint256 amount)',
        'event Withdrawn(address indexed user, address indexed token, uint256 amount)'
      ]
      const lendingPoolContract = new ethers.Contract(
        CONTRACT_ADDRESSES.lendingPool,
        lendingPoolABI,
        signer.provider
      )

      const borrowingPoolABI = [
        'event Borrowed(address indexed user, address indexed token, uint256 amount)',
        'event Repaid(address indexed user, address indexed token, uint256 amount)'
      ]
      const borrowingPoolContract = new ethers.Contract(
        CONTRACT_ADDRESSES.borrowingPool,
        borrowingPoolABI,
        signer.provider
      )

      // Listen for new deposit events
      lendingPoolContract.on(
        lendingPoolContract.filters.Deposited(userAddress),
        (user, token, amount, event) => {
          setTransactions(prev => [
            {
              type: 'Deposit',
              token,
              amount,
              timestamp: new Date(),
              txHash: event.transactionHash,
              blockNumber: event.blockNumber
            },
            ...prev
          ])
        }
      )

      // Listen for new withdraw events
      lendingPoolContract.on(
        lendingPoolContract.filters.Withdrawn(userAddress),
        (user, token, amount, event) => {
          setTransactions(prev => [
            {
              type: 'Withdraw',
              token,
              amount,
              timestamp: new Date(),
              txHash: event.transactionHash,
              blockNumber: event.blockNumber
            },
            ...prev
          ])
        }
      )

      // Listen for new borrow events
      borrowingPoolContract.on(
        borrowingPoolContract.filters.Borrowed(userAddress),
        (user, token, amount, event) => {
          setTransactions(prev => [
            {
              type: 'Borrow',
              token,
              amount,
              timestamp: new Date(),
              txHash: event.transactionHash,
              blockNumber: event.blockNumber
            },
            ...prev
          ])
        }
      )

      // Listen for new repay events
      borrowingPoolContract.on(
        borrowingPoolContract.filters.Repaid(userAddress),
        (user, token, amount, event) => {
          setTransactions(prev => [
            {
              type: 'Repay',
              token,
              amount,
              timestamp: new Date(),
              txHash: event.transactionHash,
              blockNumber: event.blockNumber
            },
            ...prev
          ])
        }
      )
    }

    setupListeners()

    // Initial fetch
    fetchEvents()

    return () => {
      // Cleanup listeners if needed
    }
  }, [signer, fetchEvents])

  // Filter transactions
  const filteredTransactions = transactions.filter(tx => {
    if (filter === 'all') return true
    return tx.type.toLowerCase() === filter.toLowerCase()
  })

  // Get transaction type styling
  const getTypeColor = (type) => {
    const colors = {
      Deposit: 'bg-green-100 text-green-800',
      Withdraw: 'bg-blue-100 text-blue-800',
      Borrow: 'bg-orange-100 text-orange-800',
      Repay: 'bg-purple-100 text-purple-800'
    }
    return colors[type] || 'bg-gray-100 text-gray-800'
  }

  // Format amount
  const formatAmount = (amount) => {
    return (Number(ethers.formatUnits(amount, 18))).toFixed(2)
  }

  // Format timestamp
  const formatTime = (date) => {
    return date.toLocaleString()
  }

  if (!signer) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Connect wallet to view transaction history</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Transaction History</h2>
        <button
          onClick={fetchEvents}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'deposit', 'withdraw', 'borrow', 'repay'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="overflow-x-auto bg-white rounded-lg shadow">
        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {loading ? 'Loading transactions...' : 'No transactions found'}
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Token</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Timestamp</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">TX Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredTransactions.map((tx, idx) => (
                <tr key={`${tx.txHash}-${idx}`} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getTypeColor(tx.type)}`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-sm font-mono text-gray-700">
                    {getTokenSymbol(tx.token)}
                  </td>
                  <td className="px-6 py-3 text-right text-sm font-mono text-gray-700">
                    {formatAmount(tx.amount)}
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-600">
                    {formatTime(tx.timestamp)}
                  </td>
                  <td className="px-6 py-3 text-sm">
                    <a
                      href={`https://sepolia.etherscan.io/tx/${tx.txHash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:text-blue-800 truncate max-w-xs inline-block font-mono"
                    >
                      {tx.txHash.slice(0, 8)}...{tx.txHash.slice(-6)}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
