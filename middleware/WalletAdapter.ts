import type { Config } from "wagmi";
import {
  getAccount,
  getChainId,
  connect as wagmiConnect,
  disconnect as wagmiDisconnect,
  switchChain as wagmiSwitchChain,
} from "wagmi/actions";
import type { WalletSession, NormalizedError } from "./types";
import { ErrorNormalizer } from "./ErrorNormalizer";

/**
 * WalletAdapter - Connection Layer Abstraction
 *
 * Purpose: Hide wallet API differences and provide a unified interface
 * for wallet connection, disconnection, and chain switching.
 *
 * This layer ensures that UI components don't need to know about
 * MetaMask vs WalletConnect vs other provider differences.
 *
 * Note: This class-based implementation requires wagmi actions to be called
 * within React context. For React components, use the hooks version (useWalletAdapter)
 * from './hooks' instead.
 */
export class WalletAdapter {
  constructor(private config: Config) {}

  /**
   * Connect wallet and return session information
   *
   * @throws {NormalizedError} If connection fails
   */
  async connect(): Promise<WalletSession> {
    try {
      const connectors = this.config.connectors;
      if (connectors.length === 0) {
        throw new Error("No connectors available");
      }

      const result = await wagmiConnect(this.config, {
        connector: connectors[0],
      });

      const account = result.accounts?.[0];
      if (!account) {
        throw new Error("No account returned from wallet");
      }

      const chainId = await getChainId(this.config);

      return {
        address: account,
        chainId,
        isConnected: true,
      };
    } catch (error) {
      const normalized = ErrorNormalizer.normalize(error);
      throw normalized;
    }
  }

  /**
   * Disconnect wallet
   */
  disconnect(): void {
    wagmiDisconnect(this.config);
  }

  /**
   * Switch to a specific chain
   *
   * @param chainId - Target chain ID (56 for BNB Chain, 97 for BNB Testnet)
   * @throws {NormalizedError} If chain switch fails
   */
  async switchChain(chainId: number): Promise<void> {
    try {
      await wagmiSwitchChain(this.config, { chainId });
    } catch (error) {
      const normalized = ErrorNormalizer.normalize(error);
      throw normalized;
    }
  }

  /**
   * Get current wallet session
   */
  async getSession(): Promise<WalletSession | null> {
    try {
      const account = getAccount(this.config);

      if (!account.address) {
        return null;
      }

      const chainId = await getChainId(this.config);

      return {
        address: account.address,
        chainId,
        isConnected: account.isConnected,
      };
    } catch {
      return null;
    }
  }

  /**
   * Get wagmi config (for internal use by TxExecutor)
   */
  getConfig() {
    return this.config;
  }
}
