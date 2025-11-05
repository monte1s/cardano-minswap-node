## Auto Swap (Cardano)

This project prepares a Node.js environment using Lucid to perform an ADA -> token swap on Minswap. Minswap SDK wiring will be added when the correct package name/version is available.

### Prerequisites
- Node.js 18+
- Blockfrost API key for the target network

### Setup
1. Copy `.env.example` to `.env` and fill values:
```
NETWORK=Mainnet
BLOCKFROST_API_KEY=
BLOCKFROST_MAINNET=
WALLET_PRIVATE_KEY=
```

2. Install dependencies:
```
npm install
```

### Run
```
npm run swap
```

The script prints wallet address and the target token unit for CHARLES. Next step is integrating Minswap router to actually perform the swap.

### Token
- Policy ID: `c8c711a3df70956c397cb92e1705b675b18652723cfb7f72ccd59f2d`
- Asset Name (hex): `434841524c4553` ("CHARLES")


