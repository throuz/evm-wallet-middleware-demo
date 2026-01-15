# EVM Wallet Middleware Demo

> A middleware abstraction demo focusing on wallet connection, chain switching, and transaction error normalization for BNB Chain dApp development.

## Why This Exists

This demo addresses the core friction points that dApp developers face when building on EVM-compatible chains:

1. **Wallet API Complexity**: Different wallet providers (MetaMask, WalletConnect, etc.) expose different APIs, forcing developers to handle multiple integration patterns.

2. **Error Handling Chaos**: Raw EVM errors like "gas estimation failed" or "execution reverted" are cryptic to both developers and end users. Without proper abstraction, error handling becomes a mess of string matching and guesswork.

3. **UI Coupling to Protocol Details**: Frontend components shouldn't need to understand RPC calls, gas estimation, or wallet provider internals. They should work with clean, semantic abstractions.

**This middleware demonstrates where complexity should be cut off** - at the boundary between protocol-level details and application-level logic.

## Architecture Overview

The middleware consists of three core modules, each with a single, well-defined responsibility:

```
┌─────────────────────────────────────────┐
│         UI Layer (Next.js)              │
│  (No knowledge of wallet/RPC details)    │
└──────────────┬──────────────────────────┘
               │
               │ Clean, semantic API
               │
┌──────────────▼──────────────────────────┐
│         Middleware Layer                 │
│  ┌──────────────┐  ┌──────────────┐    │
│  │WalletAdapter │  │  TxExecutor  │    │
│  │ (Connection) │  │ (Execution)  │    │
│  └──────┬───────┘  └──────┬───────┘    │
│         │                 │             │
│  ┌──────▼─────────────────▼───────┐    │
│  │    ErrorNormalizer             │    │
│  │  (Semantic Error Mapping)      │    │
│  └────────────────────────────────┘    │
└──────────────┬──────────────────────────┘
               │
               │ Uses wagmi/viem
               │
┌──────────────▼──────────────────────────┐
│      Protocol Layer (wagmi/viem)        │
│  (Wallet providers, RPC, EVM)           │
└─────────────────────────────────────────┘
```

### 1. WalletAdapter (Connection Layer)

**Responsibility**: Abstract wallet connection, disconnection, and chain switching.

**What it hides**:
- Wallet provider API differences
- Connection state management complexity
- Chain switching logic

**What it provides**:
- `connect()`: Returns a clean `WalletSession` object
- `disconnect()`: Clean disconnection
- `switchChain(chainId)`: Unified chain switching
- `getSession()`: Current connection state

**Key Design Decision**: All wallet-specific errors are normalized before being thrown, so UI never sees raw provider errors.

### 2. TxExecutor (Transaction Execution Layer)

**Responsibility**: Handle transaction sending with proper error wrapping and result normalization.

**What it handles**:
- Gas estimation (and its failures)
- Transaction broadcasting
- Receipt waiting
- Error catching and normalization

**What it provides**:
- `sendTransaction(txParams)`: Send any transaction with normalized errors
- `sendTransfer(to, value)`: Helper for simple transfers

**Key Design Decision**: Gas estimation failures are caught and mapped to semantic error types (`GAS_ESTIMATION_FAILED`), not thrown as raw RPC errors.

### 3. ErrorNormalizer (Semantic Error Layer)

**Responsibility**: Transform low-level errors into stable, domain-level error types.

**Error Types**:
- `USER_REJECTED`: User cancelled the transaction
- `INSUFFICIENT_FUNDS`: Not enough balance
- `GAS_ESTIMATION_FAILED`: Transaction would fail (contract revert, etc.)
- `RPC_ERROR`: Network/connection issues
- `CHAIN_MISMATCH`: Wrong network selected
- `WALLET_NOT_CONNECTED`: Wallet not connected
- `WALLET_NOT_INSTALLED`: Wallet extension not found (with installation guidance)
- `UNKNOWN_ERROR`: Fallback for unhandled cases

**Key Design Decision**: Error normalization happens at the middleware boundary, not in UI components. This ensures consistent error handling across the entire application.

## Error Handling Philosophy

### The Problem

Without middleware, dApp developers face errors like:

```typescript
// Raw error from wallet/RPC
catch (error) {
  // What is this? How do I handle it?
  if (error.message.includes('user rejected')) { ... }
  else if (error.code === 4001) { ... }
  else if (error.data?.message?.includes('insufficient')) { ... }
  // ... endless string matching
}
```

### The Solution

With middleware, errors are semantic and stable:

```typescript
try {
  await executor.sendTransaction(tx);
} catch (error) {
  // error.type is always one of: USER_REJECTED | INSUFFICIENT_FUNDS | ...
  // error.message is user-friendly
  // error.originalError is available for debugging if needed
  
  switch (error.type) {
    case 'USER_REJECTED':
      // User cancelled - no action needed
      break;
    case 'INSUFFICIENT_FUNDS':
      // Show balance requirement
      break;
    // ... clear, semantic handling
  }
}
```

**Why this matters**: 
- UI components don't need to understand EVM error codes
- Error messages can be localized
- Error handling is consistent across the app
- New error types can be added without changing UI code

## What I Would Change at Scale

### 1. Multi-Chain Support

Currently, the middleware is designed for BNB Chain. At scale, I would:

- Abstract chain configuration into a `ChainConfig` interface
- Support dynamic chain addition/removal
- Provide chain-specific error mappings (some chains have unique error patterns)

```typescript
interface ChainConfig {
  chainId: number;
  name: string;
  rpcUrl: string;
  errorMappings?: ChainErrorMapping;
}
```

### 2. SDK Distribution

To make this consumable by other developers:

- Package as `@bnb-chain/middleware` npm package
- Provide React hooks wrapper (`useWallet`, `useTransaction`)
- Support tree-shaking for smaller bundle sizes
- TypeScript-first with comprehensive type exports

### 3. Server-Side Middleware

For applications that need server-side transaction simulation or validation:

- Extract error normalization logic into a shared package
- Provide server-side RPC client wrapper
- Support transaction simulation before user signs

### 4. Error Analytics

At scale, understanding error patterns is crucial:

- Log normalized errors (not raw errors) to analytics
- Track error rates by type
- Identify common failure patterns
- Help prioritize infrastructure improvements

### 5. Retry Logic

For transient errors (RPC_ERROR), implement intelligent retry:

- Exponential backoff for RPC errors
- Never retry USER_REJECTED or INSUFFICIENT_FUNDS
- Configurable retry limits

### 6. Transaction Queue

For complex dApps that send multiple transactions:

- Queue transactions with dependency management
- Batch transactions where possible
- Provide transaction status callbacks

## Technical Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Web3 Library**: wagmi v2 + viem
- **Styling**: Tailwind CSS
- **Chains**: BNB Chain (Mainnet + Testnet)

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to see the demo.

## Usage Example

### React Hooks (Recommended)

```typescript
import { useWalletAdapter, useTxExecutor } from '@/middleware/hooks';

function MyComponent() {
  const wallet = useWalletAdapter();
  const executor = useTxExecutor();

  const handleSend = async () => {
    try {
      // Connect wallet (if not already connected)
      if (!wallet.session) {
        const session = await wallet.connect();
        console.log('Connected:', session.address);
      }
      
      // Send transaction
      const result = await executor.sendTransfer(
        wallet.session!.address,
        BigInt('1000000000000000') // 0.001 BNB
      );
      
      console.log('Transaction hash:', result.hash);
    } catch (error) {
      // Error is already normalized
      if (error.type === 'WALLET_NOT_INSTALLED') {
        // Show installation UI
      }
      console.error(error.type, error.message);
    }
  };
}
```

### Class-Based API (Framework Agnostic)

```typescript
import { WalletAdapter, TxExecutor } from '@/middleware';
import { useConfig } from 'wagmi';

function MyComponent() {
  const config = useConfig();
  const adapter = new WalletAdapter(config);
  const executor = new TxExecutor(adapter);

  const handleSend = async () => {
    try {
      const session = await adapter.connect();
      const result = await executor.sendTransfer(
        session.address,
        BigInt('1000000000000000')
      );
      console.log('Transaction hash:', result.hash);
    } catch (error) {
      console.error(error.type, error.message);
    }
  };
}
```

**Note**: The hooks version is recommended for React applications as it ensures wagmi actions are called within React context. The class-based API is available for framework-agnostic usage or when you need more control.

## Design Principles

1. **Single Responsibility**: Each module has one clear purpose
2. **Error Normalization at Boundaries**: Errors are transformed at the middleware boundary, not in UI
3. **Type Safety**: Full TypeScript support with strict types
4. **Developer Experience**: Clean API that hides complexity
5. **Extensibility**: Easy to add new error types or transaction types

## Why This Approach Matters for BNB Chain Middleware

BNB Chain middleware needs to:

1. **Reduce Developer Friction**: dApp developers should focus on building features, not wrestling with wallet APIs
2. **Improve User Experience**: Semantic errors lead to better error messages and recovery flows
3. **Enable Scale**: Consistent abstractions make it easier to maintain and extend middleware
4. **Support Ecosystem**: As BNB Chain grows, middleware must support diverse use cases (DeFi, NFTs, gaming, etc.)

This demo shows how middleware can abstract complexity while remaining flexible and extensible.

---

**Note**: This is a demonstration artifact, not a production-ready library. It focuses on showing middleware design thinking rather than feature completeness.
