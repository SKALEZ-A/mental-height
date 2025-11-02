import { ethers } from 'ethers';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { redisClient } from '../config/redis';
import { TokenService } from './token.service';
import { ApiError } from '../utils/errors';

const prisma = new PrismaClient();

export class Web3Service {
  private tokenService: TokenService;

  constructor() {
    this.tokenService = new TokenService();
  }

  async generateNonce(address: string): Promise<string> {
    const normalizedAddress = address.toLowerCase();
    const nonce = crypto.randomBytes(32).toString('hex');
    
    await redisClient.setEx(
      `web3:nonce:${normalizedAddress}`,
      300, // 5 minutes
      nonce
    );

    return nonce;
  }

  async verifySignature(address: string, signature: string) {
    const normalizedAddress = address.toLowerCase();
    
    const nonce = await redisClient.get(`web3:nonce:${normalizedAddress}`);
    
    if (!nonce) {
      throw new ApiError(400, 'Nonce not found or expired');
    }

    const message = `Sign this message to authenticate with Local Service Exchange Network.\n\nNonce: ${nonce}`;
    
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      
      if (recoveredAddress.toLowerCase() !== normalizedAddress) {
        throw new ApiError(401, 'Invalid signature');
      }

      await redisClient.del(`web3:nonce:${normalizedAddress}`);

      let user = await prisma.user.findFirst({
        where: { web3Address: normalizedAddress }
      });

      if (!user) {
        user = await this.createWeb3User(normalizedAddress);
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() }
      });

      const tokens = await this.tokenService.generateTokens(user.id);

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          accountType: user.accountType,
          web3Address: user.web3Address
        },
        tokens
      };
    } catch (error) {
      throw new ApiError(401, 'Invalid signature');
    }
  }

  async linkWeb3Address(userId: string, address: string, signature: string) {
    const normalizedAddress = address.toLowerCase();
    
    const nonce = await redisClient.get(`web3:nonce:${normalizedAddress}`);
    
    if (!nonce) {
      throw new ApiError(400, 'Nonce not found or expired');
    }

    const message = `Link this wallet to your account.\n\nNonce: ${nonce}`;
    
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      
      if (recoveredAddress.toLowerCase() !== normalizedAddress) {
        throw new ApiError(401, 'Invalid signature');
      }

      const existingUser = await prisma.user.findFirst({
        where: { web3Address: normalizedAddress }
      });

      if (existingUser && existingUser.id !== userId) {
        throw new ApiError(409, 'This wallet is already linked to another account');
      }

      await prisma.user.update({
        where: { id: userId },
        data: { web3Address: normalizedAddress }
      });

      await redisClient.del(`web3:nonce:${normalizedAddress}`);

      return { success: true };
    } catch (error) {
      throw new ApiError(401, 'Invalid signature');
    }
  }

  async unlinkWeb3Address(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { web3Address: null }
    });
  }

  private async createWeb3User(address: string) {
    const shortAddress = `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
    
    const user = await prisma.user.create({
      data: {
        email: `${address}@web3.local`,
        passwordHash: crypto.randomBytes(32).toString('hex'),
        firstName: 'Web3',
        lastName: `User ${shortAddress}`,
        accountType: 'CLIENT',
        web3Address: address.toLowerCase(),
        emailVerified: true
      }
    });

    await prisma.clientProfile.create({
      data: {
        userId: user.id,
        preferredCategories: [],
        savedProviders: []
      }
    });

    await prisma.timeBankAccount.create({
      data: {
        userId: user.id,
        balance: 0,
        pendingCredits: 0,
        totalEarned: 0,
        totalSpent: 0
      }
    });

    await prisma.reputationScore.create({
      data: {
        userId: user.id,
        overallScore: 0,
        reviewScore: 0,
        completionRate: 0,
        responseTimeScore: 0,
        verificationScore: 0,
        experienceScore: 0,
        disputeScore: 0,
        trustLevel: 'NEW',
        totalReviews: 0,
        averageRating: 0,
        blockchainRecords: []
      }
    });

    return user;
  }

  async getWeb3Balance(address: string): Promise<string> {
    try {
      const provider = new ethers.JsonRpcProvider(process.env.WEB3_RPC_URL);
      const balance = await provider.getBalance(address);
      return ethers.formatEther(balance);
    } catch (error) {
      throw new ApiError(500, 'Failed to fetch wallet balance');
    }
  }

  async verifySmartContract(contractAddress: string): Promise<boolean> {
    try {
      const provider = new ethers.JsonRpcProvider(process.env.WEB3_RPC_URL);
      const code = await provider.getCode(contractAddress);
      return code !== '0x';
    } catch (error) {
      return false;
    }
  }
}
