/**
 * Domain-level error types that are stable and user-friendly
 * These abstract away the complexity of EVM/RPC/wallet-specific errors
 */
export type TxError =
  | 'USER_REJECTED'
  | 'INSUFFICIENT_FUNDS'
  | 'GAS_ESTIMATION_FAILED'
  | 'RPC_ERROR'
  | 'UNKNOWN_ERROR'
  | 'CHAIN_MISMATCH'
  | 'WALLET_NOT_CONNECTED'
  | 'WALLET_NOT_INSTALLED';

/**
 * Normalized error structure
 */
export interface NormalizedError {
  type: TxError;
  message: string;
  originalError?: unknown;
}

/**
 * Wallet session information
 */
export interface WalletSession {
  address: string;
  chainId: number;
  isConnected: boolean;
}

/**
 * Transaction result
 */
export interface TxResult {
  hash: string;
  success: boolean;
}

/**
 * Transaction execution error
 */
export interface TxExecutionError extends NormalizedError {
  type: Exclude<TxError, 'WALLET_NOT_CONNECTED' | 'CHAIN_MISMATCH'>;
}
