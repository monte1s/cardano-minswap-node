import * as Cardano from '@emurgo/cardano-serialization-lib-nodejs';
import bip39 from 'bip39';

/**
 * Derive wallet address and private key from mnemonic phrase
 * @param {string} mnemonic - The mnemonic phrase
 * @param {number} networkId - Network ID: 1 = Mainnet, 0 = Testnet
 * @returns {Object} Object containing address, privateKey (bech32), and publicKey (hex)
 */
export function deriveWalletFromMnemonic(mnemonic, networkId = 1) {
    // Convert mnemonic to entropy
    const entropy = bip39.mnemonicToEntropy(mnemonic);

    // Create root key from entropy
    const rootKey = Cardano.Bip32PrivateKey.from_bip39_entropy(
        Buffer.from(entropy, 'hex'),
        Buffer.from('')
    );

    // Get the root public key
    const publicKey = rootKey.to_raw_key().to_public();
    const keyHash = publicKey.hash();

    // Create base address for the root key
    const baseAddress = Cardano.BaseAddress.new(
        networkId,
        Cardano.Credential.from_keyhash(keyHash),
        Cardano.Credential.from_keyhash(keyHash)
    );

    return {
        address: baseAddress.to_address().to_bech32(),
        privateKey: rootKey.to_raw_key().to_bech32(),
        publicKey: publicKey.to_hex(),
        rawPrivateKey: rootKey.to_raw_key()
    };
}

/**
 * Get Network ID from environment variable or default
 * @returns {number} 0 for Testnet, 1 for Mainnet
 */
export function getNetworkId() {
    const network = process.env.NETWORK || 'Mainnet';
    return network === 'Mainnet' ? 1 : 0;
}
