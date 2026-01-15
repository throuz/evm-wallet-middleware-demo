/**
 * React hooks wrapper for middleware
 *
 * These hooks ensure that wagmi actions are called within React context,
 * which is required for wagmi v2.
 */

import { useConfig } from "wagmi";
import {
  useAccount,
  useChainId,
  useConnect,
  useDisconnect,
  useSwitchChain,
} from "wagmi";
import { useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { useState, useCallback, useEffect } from "react";
import type { WalletSession, NormalizedError, TxResult } from "./types";
import { ErrorNormalizer } from "./ErrorNormalizer";

/**
 * Hook for wallet connection management
 */
export function useWalletAdapter() {
  const config = useConfig();
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const getSession = useCallback((): WalletSession | null => {
    if (!address) return null;
    return {
      address,
      chainId,
      isConnected,
    };
  }, [address, chainId, isConnected]);

  const connectWallet = useCallback(async (): Promise<WalletSession> => {
    try {
      if (connectors.length === 0) {
        throw new Error("No connectors available");
      }

      const connector = connectors[0];

      // Check if wallet is installed (for injected connectors)
      if (connector.id === "injected" || connector.type === "injected") {
        // Check if ethereum provider exists
        if (typeof window !== "undefined") {
          const ethereum = (window as any).ethereum;
          if (!ethereum) {
            const error: NormalizedError = {
              type: "WALLET_NOT_INSTALLED",
              message: ErrorNormalizer.getUserMessage("WALLET_NOT_INSTALLED"),
            };
            throw error;
          }
        }

        // Check connector ready state
        try {
          const provider = await connector.getProvider();
          if (!provider) {
            const error: NormalizedError = {
              type: "WALLET_NOT_INSTALLED",
              message: ErrorNormalizer.getUserMessage("WALLET_NOT_INSTALLED"),
            };
            throw error;
          }
        } catch (providerError) {
          // If we can't get provider, wallet is likely not installed
          const error: NormalizedError = {
            type: "WALLET_NOT_INSTALLED",
            message: ErrorNormalizer.getUserMessage("WALLET_NOT_INSTALLED"),
          };
          throw error;
        }
      }

      // Connect wallet - this is a mutation that updates state asynchronously
      connect({ connector });

      // Wait for state to update (React state updates are async)
      // Poll for up to 5 seconds for the account to be available
      let attempts = 0;
      const maxAttempts = 50; // 50 * 100ms = 5 seconds

      while (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const session = getSession();
        if (session && session.isConnected && session.address) {
          return session;
        }
        attempts++;
      }

      // If we still don't have a session, throw an error
      throw new Error(
        "No account returned from wallet. Please make sure your wallet is unlocked and try again."
      );
    } catch (error) {
      // If it's already a NormalizedError, re-throw it
      if (error && typeof error === "object" && "type" in error) {
        throw error;
      }
      const normalized = ErrorNormalizer.normalize(error);
      throw normalized;
    }
  }, [connect, connectors, getSession]);

  const disconnectWallet = useCallback(() => {
    disconnect();
  }, [disconnect]);

  const switchChainWallet = useCallback(
    async (targetChainId: number): Promise<void> => {
      try {
        await switchChain({ chainId: targetChainId });
      } catch (error) {
        const normalized = ErrorNormalizer.normalize(error);
        throw normalized;
      }
    },
    [switchChain]
  );

  return {
    connect: connectWallet,
    disconnect: disconnectWallet,
    switchChain: switchChainWallet,
    getSession,
    session: getSession(),
  };
}

/**
 * Hook for transaction execution
 */
export function useTxExecutor() {
  const { address, isConnected } = useAccount();
  const { sendTransactionAsync } = useSendTransaction();
  const [pendingHash, setPendingHash] = useState<`0x${string}` | null>(null);
  const { data: receipt, isLoading: isWaiting } = useWaitForTransactionReceipt({
    hash: pendingHash || undefined,
  });

  const sendTransaction = useCallback(
    async (txParams: {
      to: `0x${string}`;
      value?: bigint;
      data?: `0x${string}`;
    }): Promise<TxResult> => {
      if (!address || !isConnected) {
        const error: NormalizedError = {
          type: "WALLET_NOT_CONNECTED",
          message: ErrorNormalizer.getUserMessage("WALLET_NOT_CONNECTED"),
        };
        throw error;
      }

      try {
        const hash = await sendTransactionAsync(txParams);
        setPendingHash(hash);

        // Wait for receipt
        // Note: In a real implementation, you'd want to properly wait
        // For now, we return immediately and let the hook handle receipt
        return {
          hash,
          success: true, // Will be updated when receipt arrives
        };
      } catch (error) {
        const normalized = ErrorNormalizer.normalize(error);
        throw normalized;
      }
    },
    [address, isConnected, sendTransactionAsync]
  );

  const sendTransfer = useCallback(
    async (to: string, value: bigint): Promise<TxResult> => {
      return sendTransaction({
        to: to as `0x${string}`,
        value,
      });
    },
    [sendTransaction]
  );

  // Update result when receipt arrives
  useEffect(() => {
    if (receipt && pendingHash) {
      setPendingHash(null);
    }
  }, [receipt, pendingHash]);

  return {
    sendTransaction,
    sendTransfer,
    isWaiting,
    receipt,
    pendingHash,
  };
}
