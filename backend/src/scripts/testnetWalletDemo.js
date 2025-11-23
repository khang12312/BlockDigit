#!/usr/bin/env node

/**
 * Testnet Wallet Demo
 * --------------------------------------------
 * Helper script to exercise the non-custodial wallet flow on a test network.
 *
 * Features:
 *  - --generate : create a brand new wallet and print the secrets (address/private key/mnemonic)
 *  - --balance  : fetch the native balance for a wallet address
 *  - --send     : send native currency from a private key to a recipient address
 *
 * Defaults to the Ethereum Sepolia testnet. You can override with --network polygon or --network bsc
 * if you have configured the corresponding RPC credentials in your environment.
 *
 * Usage examples:
 *  node src/scripts/testnetWalletDemo.js --generate
 *  node src/scripts/testnetWalletDemo.js --balance --address 0x123... --network sepolia
 *  node src/scripts/testnetWalletDemo.js --send --fromPrivateKey 0xabc... --to 0xdef... --amount 0.01 --network sepolia
 */

const path = require('path');
const chalk = require('chalk');
const { ethers } = require('ethers');

// Ensure we load environment variables from backend/.env
const dotenvPath = path.resolve(__dirname, '../../.env');
require('dotenv').config({ path: dotenvPath });

const blockchainService = require('../services/blockchain');

const DEFAULT_NETWORK = 'sepolia';
const SUPPORTED_NETWORKS = ['sepolia', 'ethereum', 'polygon', 'bsc'];

function parseFlags() {
  const args = process.argv.slice(2);
  const flags = {};

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (!arg.startsWith('--')) continue;

    const key = arg.slice(2);
    const next = args[i + 1];
    if (next && !next.startsWith('--')) {
      flags[key] = next;
      i += 1;
    } else {
      flags[key] = true;
    }
  }

  return flags;
}

function printBanner() {
  console.log(chalk.cyan.bold('\n🔧 Block Digit Wallet – Testnet Demo'));
  console.log(chalk.gray('======================================='));
}

function printUsage() {
  printBanner();
  console.log(`
${chalk.bold('Usage:')} node src/scripts/testnetWalletDemo.js [options]

${chalk.bold('Core options:')}
  --generate                   Create a brand new wallet and print secrets
  --balance --address <addr>   Fetch the native balance for an address
  --send --fromPrivateKey <pk> --to <addr> --amount <value>
                               Send native currency from PK to recipient

${chalk.bold('Common flags:')}
  --network <name>             Network to use (default: sepolia)
  --help                       Show this help message

${chalk.bold('Testnet workflow suggestion:')}
  1. Run with --generate to create a wallet (copy the private key securely).
  2. Visit a faucet (e.g. https://sepoliafaucet.com/) and fund the address.
  3. Check the balance with --balance once the transaction confirms.
  4. Use --send to transfer funds to another address for end-to-end validation.
`);
}

async function handleGenerate(network) {
  const result = blockchainService.generateWallet();

  if (!result.success) {
    throw new Error(result.error || 'Failed to generate wallet');
  }

  console.log(chalk.green('\n✅ Wallet generated successfully!'));
  console.log(`${chalk.bold('Network:')} ${network}`);
  console.log(`${chalk.bold('Address:')} ${result.address}`);
  console.log(`${chalk.bold('Private Key:')} ${result.privateKey}`);
  if (result.mnemonic) {
    console.log(`${chalk.bold('Mnemonic:')} ${result.mnemonic}`);
  }

  console.log(`
${chalk.yellow('⚠️  Important:')} Store the private key (and mnemonic) securely. Anyone with access
can control the funds in this wallet.
`);
}

async function handleBalance(network, address) {
  if (!ethers.isAddress(address)) {
    throw new Error(`Invalid address: ${address}`);
  }

  const result = await blockchainService.getBalance(address, network);
  if (!result.success) {
    throw new Error(result.error || 'Failed to fetch balance');
  }

  console.log(chalk.green('\n✅ Balance fetched successfully!'));
  console.log(`${chalk.bold('Network:')} ${network}`);
  console.log(`${chalk.bold('Address:')} ${address}`);
  console.log(`${chalk.bold('Balance:')} ${result.balance} ${result.symbol}`);
  console.log(`${chalk.bold('Provider:')} ${result.provider}`);
}

async function handleSend(network, fromPrivateKey, toAddress, amount) {
  if (!fromPrivateKey || !fromPrivateKey.startsWith('0x')) {
    throw new Error('fromPrivateKey must be provided and start with 0x');
  }

  if (!ethers.isAddress(toAddress)) {
    throw new Error(`Invalid recipient address: ${toAddress}`);
  }

  if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
    throw new Error('Amount must be a positive number');
  }

  console.log(chalk.blue(`\n🚀 Broadcasting transaction on ${network}...`));

  const result = await blockchainService.sendNativeCurrency(
    fromPrivateKey,
    toAddress,
    String(amount),
    network
  );

  if (!result.success) {
    throw new Error(result.error || 'Transaction failed');
  }

  console.log(chalk.green('\n✅ Transaction sent successfully!'));
  console.log(`${chalk.bold('Tx Hash:')} ${result.txHash}`);
  console.log(`${chalk.bold('From:')} ${result.from}`);
  console.log(`${chalk.bold('To:')} ${result.to}`);
  console.log(`${chalk.bold('Amount:')} ${result.amount}`);
  console.log(`${chalk.bold('Network:')} ${result.network}`);
  console.log(`
Track the transaction on a block explorer (e.g. https://sepolia.etherscan.io/tx/${result.txHash}).
`);
}

async function main() {
  const flags = parseFlags();

  if (flags.help || Object.keys(flags).length === 0) {
    printUsage();
    return;
  }

  const network = (flags.network || DEFAULT_NETWORK).toLowerCase();
  if (!SUPPORTED_NETWORKS.includes(network)) {
    throw new Error(`Unsupported network "${network}". Supported: ${SUPPORTED_NETWORKS.join(', ')}`);
  }

  printBanner();

  if (flags.generate) {
    await handleGenerate(network);
    return;
  }

  if (flags.balance) {
    if (!flags.address) {
      throw new Error('The --balance option requires --address <walletAddress>');
    }
    await handleBalance(network, flags.address);
    return;
  }

  if (flags.send) {
    if (!flags.fromPrivateKey || !flags.to || !flags.amount) {
      throw new Error('The --send option requires --fromPrivateKey, --to, and --amount');
    }
    await handleSend(network, flags.fromPrivateKey, flags.to, flags.amount);
    return;
  }

  console.log(chalk.red('\nNo action specified.')); 
  printUsage();
}

main().catch((error) => {
  console.error(`\n${chalk.red('✖ Error:')} ${error.message}`);
  process.exitCode = 1;
});
