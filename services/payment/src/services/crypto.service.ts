import { ethers } from 'ethers';
import { PrismaClient } from '@prisma/client';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

const prisma = new PrismaClient();

export class CryptoService {
  private provider: ethers.JsonRpcProvider;
  private supportedCurrencies: string[];

  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.WEB3_RPC_URL || 'https://mainnet.infura.io/v3/YOUR_KEY');
    this.supportedCurrencies = ['ETH', 'USDT', 'USDC', 'DAI'];
  }

  async createPayment(data: {
    bookingId: string;
    cryptocurrency: string;
    userId: string;
  }) {
    if (!this.supportedCurrencies.includes(data.cryptocurrency)) {
      throw new ApiError(400, 'Unsupported cryptocurrency');
    }

    const booking = await prisma.booking.findUnique({
      where: { id: data.bookingId }
    });

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (booking.clientId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    const exchangeRate = await this.getExchangeRate(booking.currency, data.cryptocurrency);
    const cryptoAmount = Number(booking.totalAmount) * exchangeRate;

    const depositAddress = await this.generateDepositAddress(data.userId);

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        payerId: booking.clientId,
        payeeId: booking.providerId,
        amount: booking.totalAmount,
        currency: data.cryptocurrency,
        paymentMethodType: 'CRYPTO',
        paymentProvider: 'blockchain',
        status: 'pending'
      }
    });

    logger.info(`Crypto payment created: ${payment.id}`);

    return {
      paymentId: payment.id,
      depositAddress,
      amount: cryptoAmount,
      cryptocurrency: data.cryptocurrency,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
    };
  }

  async verifyPayment(data: {
    paymentId: string;
    transactionHash: string;
    userId: string;
  }) {
    const payment = await prisma.payment.findUnique({
      where: { id: data.paymentId },
      include: { booking: true }
    });

    if (!payment) {
      throw new ApiError(404, 'Payment not found');
    }

    if (payment.payerId !== data.userId) {
      throw new ApiError(403, 'Unauthorized');
    }

    try {
      const transaction = await this.provider.getTransaction(data.transactionHash);

      if (!transaction) {
        throw new ApiError(400, 'Transaction not found');
      }

      const receipt = await this.provider.getTransactionReceipt(data.transactionHash);

      if (!receipt) {
        throw new ApiError(400, 'Transaction not confirmed yet');
      }

      if (receipt.status !== 1) {
        throw new ApiError(400, 'Transaction failed');
      }

      const confirmations = await this.provider.getBlockNumber() - receipt.blockNumber;

      if (confirmations < 3) {
        throw new ApiError(400, 'Insufficient confirmations');
      }

      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'completed',
          transactionId: data.transactionHash,
          completedAt: new Date()
        }
      });

      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: { paymentStatus: 'PAID' }
      });

      logger.info(`Crypto payment verified: ${payment.id}`);

      return {
        paymentId: payment.id,
        status: 'completed',
        transactionHash: data.transactionHash,
        confirmations
      };
    } catch (error: any) {
      logger.error('Crypto payment verification failed:', error);
      throw new ApiError(500, error.message || 'Failed to verify payment');
    }
  }

  private async getExchangeRate(fiatCurrency: string, cryptocurrency: string): Promise<number> {
    // Mock exchange rate - in production, fetch from API like CoinGecko
    const rates: Record<string, number> = {
      'ETH': 0.0005,
      'USDT': 1.0,
      'USDC': 1.0,
      'DAI': 1.0
    };

    return rates[cryptocurrency] || 1.0;
  }

  private async generateDepositAddress(userId: string): Promise<string> {
    // In production, generate unique deposit address per user/payment
    // For now, return a mock address
    const wallet = ethers.Wallet.createRandom();
    return wallet.address;
  }

  async getTransactionStatus(transactionHash: string) {
    try {
      const transaction = await this.provider.getTransaction(transactionHash);

      if (!transaction) {
        return {
          status: 'not_found',
          confirmations: 0
        };
      }

      const receipt = await this.provider.getTransactionReceipt(transactionHash);

      if (!receipt) {
        return {
          status: 'pending',
          confirmations: 0
        };
      }

      const confirmations = await this.provider.getBlockNumber() - receipt.blockNumber;

      return {
        status: receipt.status === 1 ? 'confirmed' : 'failed',
        confirmations,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error: any) {
      logger.error('Failed to get transaction status:', error);
      throw new ApiError(500, 'Failed to get transaction status');
    }
  }

  async estimateGasFee(cryptocurrency: string): Promise<string> {
    try {
      const feeData = await this.provider.getFeeData();
      const gasPrice = feeData.gasPrice || BigInt(0);
      const estimatedGas = BigInt(21000); // Standard ETH transfer

      const gasFee = gasPrice * estimatedGas;
      return ethers.formatEther(gasFee);
    } catch (error: any) {
      logger.error('Failed to estimate gas fee:', error);
      throw new ApiError(500, 'Failed to estimate gas fee');
    }
  }

  async validateAddress(address: string): Promise<boolean> {
    try {
      return ethers.isAddress(address);
    } catch {
      return false;
    }
  }

  async getWalletBalance(address: string, cryptocurrency: string): Promise<string> {
    try {
      if (cryptocurrency === 'ETH') {
        const balance = await this.provider.getBalance(address);
        return ethers.formatEther(balance);
      } else {
        // For ERC-20 tokens, would need contract ABI and address
        return '0';
      }
    } catch (error: any) {
      logger.error('Failed to get wallet balance:', error);
      throw new ApiError(500, 'Failed to get wallet balance');
    }
  }
}
