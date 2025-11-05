import 'dotenv/config';
import {
    ADA,
    BlockfrostAdapter,
    calculateAmountWithSlippageTolerance,
    DexV2,
    DexV2Calculation,
    getBackendBlockfrostLucidInstance,
    NetworkId, 
    OrderV2
} from "@minswap/sdk";
import {BlockFrostAPI} from "@blockfrost/blockfrost-js";
import { deriveWalletFromMnemonic } from './utils.js';

export async function swapExactInV2TxExample() {
    const networkId = NetworkId.MAINNET;
    const mnemonic = process.env.WALLET_PRIVATE_KEY;
    const blockfrostUrl = process.env.BLOCKFROST_MAINNET;
    const blockfrostProjectId = process.env.BLOCKFROST_API_KEY;

    if (!mnemonic) {
        throw new Error('WALLET_PRIVATE_KEY (mnemonic) is missing in .env');
    }

    const walletData = deriveWalletFromMnemonic(mnemonic, networkId);
    const address = walletData.address;
    const privateKey = walletData.privateKey;

    console.log('Derived wallet address:', address);

    const lucid = await getBackendBlockfrostLucidInstance(
        networkId,
        blockfrostProjectId,
        blockfrostUrl,
        address
    );

    const adapter = new BlockfrostAdapter(
        networkId,
        new BlockFrostAPI({
            projectId: blockfrostProjectId,
            network: "mainnet",
        })
    );

    const CHARLES = {
        policyId: "c8c711a3df70956c397cb92e1705b675b18652723cfb7f72ccd59f2d",
        tokenName: "434841524c4553",
    };

    const utxos = await lucid.utxosAt(address);

	// Ensure the wallet has enough ADA to cover swap and fees
    const adaBalance = utxos.reduce((sum, u) => {
        const lovelace = (u.assets && typeof u.assets.lovelace === 'bigint') ? u.assets.lovelace : 0n;
        return sum + lovelace;
    }, 0n);
	console.log(adaBalance)
    if (adaBalance === 0n) {
        throw new Error(
            `Insufficient funds: wallet has 0 lovelace. Fund the testnet address ${address} with preprod ADA before swapping.`
        );
    }

    const assetA = ADA;
    const assetB = CHARLES;

    const pool = await adapter.getV2PoolByPair(assetA, assetB);
    if (!pool) {
        throw new Error("Pool not found");
    }

    const swapAmount = 1_000_000n; // 1 ADA in lovelace; adjust as needed
    const amountOut = DexV2Calculation.calculateAmountOut({
        reserveIn: pool.reserveA,
        reserveOut: pool.reserveB,
        amountIn: swapAmount,
        tradingFeeNumerator: pool.feeA[0],
    });

    if (amountOut <= 0n) {
        throw new Error(`Quoted output is zero for amountIn=${swapAmount} lovelace. Increase amountIn or choose a different pool.`);
    }

    // 20% slippage tolerance
    const acceptedAmountOut = calculateAmountWithSlippageTolerance({
        slippageTolerancePercent: 20,
        amount: amountOut,
        type: "down",
    });

    if (acceptedAmountOut <= 0n) {
        throw new Error(`minimum amount out must be positive. amountOut=${amountOut}, after slippage=${acceptedAmountOut}. Increase amountIn.`);
    }

    const txComplete = await new DexV2(lucid, adapter).createBulkOrdersTx({
        sender: address,
        availableUtxos: utxos,
        orderOptions: [
            {
                type: OrderV2.StepType.SWAP_EXACT_IN,
                amountIn: swapAmount,
                assetIn: assetA,
                direction: OrderV2.Direction.A_TO_B,
                minimumAmountOut: acceptedAmountOut,
                lpAsset: pool.lpAsset,
                isLimitOrder: false,
                killOnFailed: false,
            },
        ],
    });

    const signedTx = await txComplete
        .signWithPrivateKey(privateKey)
        .commit();
    const txId = await signedTx.submit();

    console.log(`Transaction submitted successfully: ${txId}`);
}

void swapExactInV2TxExample();


