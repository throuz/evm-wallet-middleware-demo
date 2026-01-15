import type { NormalizedError, TxError } from './types';

/**
 * ErrorNormalizer - Semantic Error Layer
 * 
 * Purpose: Transform low-level EVM/RPC/wallet errors into stable, 
 * domain-level error types that UI can handle without understanding 
 * the underlying protocol details.
 * 
 * This is the core value proposition of middleware: abstract complexity
 * so that dApp developers don't need to understand every error variant.
 */
export class ErrorNormalizer {
  /**
   * Normalize any error into a domain-level error type
   */
  static normalize(error: unknown): NormalizedError {
    const errorString = this.getErrorString(error);
    const errorMessage = this.getErrorMessage(error);

    // User rejection patterns
    if (
      errorString.includes('user rejected') ||
      errorString.includes('User rejected') ||
      errorString.includes('User denied') ||
      errorString.includes('rejected by user') ||
      errorString.includes('user cancelled')
    ) {
      return {
        type: 'USER_REJECTED',
        message: 'Transaction was rejected by user',
        originalError: error,
      };
    }

    // Insufficient funds patterns
    if (
      errorString.includes('insufficient funds') ||
      errorString.includes('insufficient balance') ||
      errorString.includes('exceeds balance')
    ) {
      return {
        type: 'INSUFFICIENT_FUNDS',
        message: 'Insufficient funds to complete transaction',
        originalError: error,
      };
    }

    // Gas estimation failures
    if (
      errorString.includes('gas') &&
      (errorString.includes('estimation') ||
        errorString.includes('estimate') ||
        errorString.includes('execution reverted'))
    ) {
      return {
        type: 'GAS_ESTIMATION_FAILED',
        message: 'Transaction would fail. Please check contract parameters.',
        originalError: error,
      };
    }

    // RPC errors
    if (
      errorString.includes('rpc') ||
      errorString.includes('network') ||
      errorString.includes('timeout') ||
      errorString.includes('ECONNREFUSED') ||
      errorString.includes('fetch failed')
    ) {
      return {
        type: 'RPC_ERROR',
        message: 'Network error. Please check your connection and try again.',
        originalError: error,
      };
    }

    // Chain mismatch
    if (
      errorString.includes('chain') &&
      (errorString.includes('mismatch') || errorString.includes('switch'))
    ) {
      return {
        type: 'CHAIN_MISMATCH',
        message: 'Please switch to the correct network',
        originalError: error,
      };
    }

    // Wallet not installed patterns
    if (
      errorString.includes('no ethereum provider') ||
      errorString.includes('no provider') ||
      errorString.includes('wallet not found') ||
      errorString.includes('no injected provider') ||
      errorString.includes('metamask not found') ||
      errorString.includes('please install metamask')
    ) {
      return {
        type: 'WALLET_NOT_INSTALLED',
        message: 'Wallet not found. Please install a Web3 wallet like MetaMask.',
        originalError: error,
      };
    }

    // Unknown error - still provide structure
    return {
      type: 'UNKNOWN_ERROR',
      message: errorMessage || 'An unexpected error occurred',
      originalError: error,
    };
  }

  /**
   * Create a user-friendly error message for a specific error type
   */
  static getUserMessage(errorType: TxError): string {
    const messages: Record<TxError, string> = {
      USER_REJECTED: 'Transaction was cancelled',
      INSUFFICIENT_FUNDS: 'You don\'t have enough funds for this transaction',
      GAS_ESTIMATION_FAILED: 'Transaction would fail. Please check the details.',
      RPC_ERROR: 'Network error. Please try again.',
      CHAIN_MISMATCH: 'Please switch to the correct network',
      WALLET_NOT_CONNECTED: 'Please connect your wallet first',
      WALLET_NOT_INSTALLED: 'Wallet not found. Please install a Web3 wallet like MetaMask.',
      UNKNOWN_ERROR: 'Something went wrong. Please try again.',
    };

    return messages[errorType];
  }

  /**
   * Extract error string for pattern matching
   */
  private static getErrorString(error: unknown): string {
    if (error instanceof Error) {
      return `${error.message} ${error.stack || ''}`.toLowerCase();
    }
    if (typeof error === 'string') {
      return error.toLowerCase();
    }
    if (error && typeof error === 'object') {
      return JSON.stringify(error).toLowerCase();
    }
    return String(error).toLowerCase();
  }

  /**
   * Extract human-readable error message
   */
  private static getErrorMessage(error: unknown): string | undefined {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    if (error && typeof error === 'object' && 'message' in error) {
      return String((error as { message: unknown }).message);
    }
    return undefined;
  }
}
