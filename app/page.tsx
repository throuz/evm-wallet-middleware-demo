"use client";

import { useState, useEffect } from "react";
import { useWalletAdapter, useTxExecutor } from "@/middleware/hooks";
import type { NormalizedError, TxResult } from "@/middleware";

export default function Home() {
  const wallet = useWalletAdapter();
  const executor = useTxExecutor();
  const [session, setSession] = useState(wallet.session);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<NormalizedError | null>(null);
  const [txResult, setTxResult] = useState<TxResult | null>(null);

  // Update session when wallet state changes
  useEffect(() => {
    setSession(wallet.session);
  }, [wallet.session]);

  const handleConnect = async () => {
    setLoading(true);
    setError(null);
    try {
      const newSession = await wallet.connect();
      setSession(newSession);
    } catch (err) {
      setError(err as NormalizedError);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = () => {
    wallet.disconnect();
    setSession(null);
    setError(null);
    setTxResult(null);
  };

  const handleSwitchChain = async (chainId: number) => {
    setLoading(true);
    setError(null);
    try {
      await wallet.switchChain(chainId);
      // Session will update automatically via useEffect
    } catch (err) {
      setError(err as NormalizedError);
    } finally {
      setLoading(false);
    }
  };

  const handleSendTestTx = async () => {
    if (!session) {
      setError({
        type: "WALLET_NOT_CONNECTED",
        message: "Please connect your wallet first",
      });
      return;
    }

    setLoading(true);
    setError(null);
    setTxResult(null);

    try {
      // Send a test transaction (0.001 BNB to self)
      const result = await executor.sendTransfer(
        session.address,
        BigInt("1000000000000000") // 0.001 BNB
      );
      setTxResult(result);
    } catch (err) {
      setError(err as NormalizedError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">EVM Wallet Middleware Demo</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          A demonstration of middleware abstraction for Web3 dApp development
        </p>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-6">
          {/* Wallet Connection Section */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">Wallet Connection</h2>
            {!session ? (
              <button
                onClick={handleConnect}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Connecting..." : "Connect Wallet"}
              </button>
            ) : (
              <div className="space-y-2">
                <div className="text-sm">
                  <strong>Address:</strong> {session.address}
                </div>
                <div className="text-sm">
                  <strong>Chain ID:</strong> {session.chainId}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleDisconnect}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Chain Switching Section */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">Chain Switching</h2>
            <div className="flex gap-2">
              <button
                onClick={() => handleSwitchChain(97)}
                disabled={loading || !session}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                Switch to BNB Testnet (97)
              </button>
              <button
                onClick={() => handleSwitchChain(56)}
                disabled={loading || !session}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                Switch to BNB Chain (56)
              </button>
            </div>
          </section>

          {/* Transaction Section */}
          <section>
            <h2 className="text-2xl font-semibold mb-4">Test Transaction</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Send 0.001 BNB to yourself (for testing error handling)
            </p>
            <button
              onClick={handleSendTestTx}
              disabled={loading || !session}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send Test Transaction"}
            </button>
          </section>

          {/* Error Display */}
          {error && (
            <section className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-4">
              <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">
                Error: {error.type}
              </h3>
              <p className="text-sm text-red-700 dark:text-red-300 mb-3">
                {error.message}
              </p>

              {/* Special handling for wallet not installed */}
              {error.type === "WALLET_NOT_INSTALLED" && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-red-700 dark:text-red-300 font-medium">
                    Install a Web3 wallet to continue:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="https://metamask.io/download/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                    >
                      Install MetaMask
                    </a>
                    <a
                      href="https://www.coinbase.com/wallet"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                    >
                      Install Coinbase Wallet
                    </a>
                  </div>
                  <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                    After installing, refresh this page and try again.
                  </p>
                </div>
              )}

              {error.originalError !== undefined &&
                error.type !== "WALLET_NOT_INSTALLED" && (
                  <details className="mt-2">
                    <summary className="text-xs text-red-600 dark:text-red-400 cursor-pointer">
                      Technical Details
                    </summary>
                    <pre className="text-xs mt-2 overflow-auto">
                      {JSON.stringify(error.originalError, null, 2)}
                    </pre>
                  </details>
                )}
            </section>
          )}

          {/* Success Display */}
          {txResult && (
            <section className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded p-4">
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                Transaction Successful
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300">
                Hash: {txResult.hash}
              </p>
              <p className="text-sm text-green-700 dark:text-green-300">
                Status: {txResult.success ? "Success" : "Failed"}
              </p>
            </section>
          )}
        </div>

        {/* Architecture Info */}
        <div className="mt-8 bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">
            Middleware Architecture
          </h2>
          <div className="space-y-2 text-sm">
            <div>
              <strong>WalletAdapter:</strong> Handles wallet connection,
              disconnection, and chain switching
            </div>
            <div>
              <strong>TxExecutor:</strong> Manages transaction execution with
              error normalization
            </div>
            <div>
              <strong>ErrorNormalizer:</strong> Transforms low-level errors into
              semantic, user-friendly types
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
