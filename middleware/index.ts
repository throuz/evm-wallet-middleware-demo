/**
 * EVM Wallet Middleware - Main Export
 * 
 * This middleware provides a clean abstraction layer for:
 * - Wallet connection and management
 * - Transaction execution with error normalization
 * - Chain switching
 * 
 * Usage:
 * ```ts
 * import { WalletAdapter, TxExecutor } from '@/middleware';
 * 
 * const adapter = new WalletAdapter();
 * const executor = new TxExecutor(adapter);
 * 
 * const session = await adapter.connect();
 * const result = await executor.sendTransfer(to, value);
 * ```
 */

export { WalletAdapter } from './WalletAdapter';
export { TxExecutor } from './TxExecutor';
export { ErrorNormalizer } from './ErrorNormalizer';
export type {
  WalletSession,
  TxResult,
  TxError,
  NormalizedError,
  TxExecutionError,
} from './types';
