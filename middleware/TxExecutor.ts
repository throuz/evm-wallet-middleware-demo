import { sendTransaction, waitForTransactionReceipt } from 'wagmi/actions';
import type { SendTransactionParameters } from 'wagmi/actions';
import type { TxResult, TxExecutionError, NormalizedError } from './types';
import { ErrorNormalizer } from './ErrorNormalizer';
import { WalletAdapter } from './WalletAdapter';

/**
 * TxExecutor - Transaction Execution Layer
 * 
 * Purpose: Handle transaction sending with proper error handling,
 * gas estimation wrapping, and result normalization.
 * 
 * This layer ensures that:
 * 1. Gas estimation errors are caught and normalized
 * 2. EVM errors are mapped to human-readable types
 * 3. Transaction results are consistently structured
 * 
 * Note: This class-based implementation requires wagmi actions to be called
 * within React context. For React components, use the hooks version (useTxExecutor)
 * from './hooks' instead.
 */
export class TxExecutor {
  constructor(private walletAdapter: WalletAdapter) {}

  /**
   * Send a transaction with error normalization
   * 
   * @param txParams - Transaction parameters
   * @returns Transaction hash and success status
   * @throws {TxExecutionError} If transaction fails
   */
  async sendTransaction(
    txParams: SendTransactionParameters
  ): Promise<TxResult> {
    const session = await this.walletAdapter.getSession();
    
    if (!session || !session.isConnected) {
      const error: NormalizedError = {
        type: 'WALLET_NOT_CONNECTED',
        message: ErrorNormalizer.getUserMessage('WALLET_NOT_CONNECTED'),
      };
      throw error;
    }

    try {
      const config = this.walletAdapter.getConfig();
      
      // Send transaction - this will throw if gas estimation fails
      const hash = await sendTransaction(config, txParams);

      // Wait for transaction receipt
      const receipt = await waitForTransactionReceipt(config, {
        hash,
      });

      return {
        hash,
        success: receipt.status === 'success',
      };
    } catch (error) {
      // Normalize the error - this is the key middleware value
      const normalized = ErrorNormalizer.normalize(error);
      
      // Type assertion for TxExecutionError (excludes connection errors)
      const txError: TxExecutionError = {
        ...normalized,
        type: normalized.type as TxExecutionError['type'],
      };
      
      throw txError;
    }
  }

  /**
   * Send a simple transfer transaction (helper method)
   */
  async sendTransfer(
    to: string,
    value: bigint
  ): Promise<TxResult> {
    return this.sendTransaction({
      to: to as `0x${string}`,
      value,
    });
  }
}
