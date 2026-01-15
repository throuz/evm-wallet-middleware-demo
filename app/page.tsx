import { WalletDemo } from "./components/WalletDemo";

export default function Home() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">EVM Wallet Middleware Demo</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          A demonstration of middleware abstraction for Web3 dApp development
        </p>

        <WalletDemo />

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
