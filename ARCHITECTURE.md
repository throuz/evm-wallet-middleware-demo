# Architecture Decision Record

## Core Design Decisions

### 1. Why Both Class-Based and Hooks API?

The middleware provides both class-based and hooks APIs:

**Class-Based API** (`WalletAdapter`, `TxExecutor`):
- **Reusability**: Classes can be instantiated multiple times with different configurations
- **State Encapsulation**: Each instance manages its own state
- **Testability**: Easier to mock and test in isolation
- **Framework Agnostic**: Can be used outside React if needed

**Hooks API** (`useWalletAdapter`, `useTxExecutor`):
- **React Context**: Ensures wagmi actions are called within React context (required for wagmi v2)
- **Better DX**: Automatic state synchronization with React
- **Recommended**: For React applications, hooks are the preferred approach

The demo uses hooks in the UI (`app/page.tsx`) but keeps class-based API available for framework-agnostic use cases.

### 2. Why Error Normalization at Middleware Boundary?

Errors are normalized in `ErrorNormalizer` before reaching UI because:

- **Consistency**: All errors follow the same structure
- **Maintainability**: Error handling logic is centralized
- **User Experience**: UI receives semantic, user-friendly errors
- **Debugging**: Original errors are preserved in `originalError` field

### 3. Why Separate WalletAdapter and TxExecutor?

Separation of concerns:

- **WalletAdapter**: Handles connection state and chain management
- **TxExecutor**: Handles transaction execution and error handling
- **Single Responsibility**: Each class has one clear purpose
- **Composability**: Can be used independently or together

### 4. Why wagmi v2?

- Modern, type-safe Web3 library
- Built on viem (lightweight, performant)
- Excellent TypeScript support
- Active maintenance and community

### 5. Error Type Design

Error types are intentionally limited and semantic:

- `USER_REJECTED`: User action (no retry needed)
- `INSUFFICIENT_FUNDS`: User action (show balance)
- `GAS_ESTIMATION_FAILED`: Contract/parameter issue (show guidance)
- `RPC_ERROR`: Network issue (can retry)
- `CHAIN_MISMATCH`: Configuration issue (switch chain)
- `WALLET_NOT_CONNECTED`: State issue (connect wallet)
- `WALLET_NOT_INSTALLED`: Missing dependency (show installation UI)
- `UNKNOWN_ERROR`: Fallback (log for investigation)

This design ensures UI can handle errors without understanding EVM internals.

### 6. Why Both Class-Based and Hooks?

The middleware provides two APIs:

- **Class-Based** (`WalletAdapter`, `TxExecutor`): Framework-agnostic, can be used outside React
- **Hooks** (`useWalletAdapter`, `useTxExecutor`): React-specific, ensures wagmi actions are called within React context

For React applications, hooks are recommended because wagmi v2 requires actions to be called within React context. The class-based API is available for cases where you need framework-agnostic middleware or more control over the connection lifecycle.

## Trade-offs

### What We Chose NOT to Include

1. **Multi-wallet Support**: Only MetaMask (injected) for simplicity
2. **Transaction Queueing**: Out of scope for demo
3. **Gas Price Optimization**: Uses default gas estimation
4. **Transaction History**: Not needed for middleware demo
5. **Contract Interaction Helpers**: Focus is on core abstraction

### What Could Be Added

1. **Retry Logic**: For transient RPC errors
2. **Transaction Batching**: For multiple transactions
3. **Gas Price Strategies**: Dynamic gas pricing
4. **Error Analytics**: Logging and monitoring
5. **SDK Packaging**: npm package distribution

## Scalability Considerations

### Current Limitations

- Single wallet provider (injected)
- Fixed chain configuration
- No error analytics
- No retry logic
- No transaction queueing

### How to Scale

1. **Multi-wallet**: Add connector abstraction layer
2. **Multi-chain**: Abstract chain configuration
3. **Error Analytics**: Add logging middleware
4. **Retry Logic**: Add retry decorator pattern
5. **Queueing**: Add transaction queue service

## Testing Strategy (Not Implemented in Demo)

For production, middleware should be tested with:

1. **Unit Tests**: Each class in isolation
2. **Integration Tests**: Full flow with mock wallet
3. **Error Scenarios**: All error types
4. **Edge Cases**: Network failures, wallet disconnects

## Performance Considerations

- **Lazy Initialization**: Classes are instantiated on demand
- **Error Normalization**: Fast pattern matching (no regex)
- **Type Safety**: Compile-time checks prevent runtime errors
- **Bundle Size**: Tree-shakeable exports
