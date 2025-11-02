import axios from 'axios';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { TokenService } from './token.service';
import { redisClient } from '../config/redis';
import { ApiError } from '../utils/errors';

const prisma = new PrismaClient();

export class OAuthService {
  private tokenService: TokenService;
  private googleClientId: string;
  private googleClientSecret: string;
  private googleRedirectUri: string;
  private facebookAppId: string;
  private facebookAppSecret: string;
  private facebookRedirectUri: string;

  constructor() {
    this.tokenService = new TokenService();
    this.googleClientId = process.env.GOOGLE_CLIENT_ID || '';
    this.googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    this.googleRedirectUri = process.env.GOOGLE_REDIRECT_URI || '';
    this.facebookAppId = process.env.FACEBOOK_APP_ID || '';
    this.facebookAppSecret = process.env.FACEBOOK_APP_SECRET || '';
    this.facebookRedirectUri = process.env.FACEBOOK_REDIRECT_URI || '';
  }

  async getGoogleAuthUrl(): Promise<string> {
    const state = crypto.randomBytes(32).toString('hex');
    
    await redisClient.setEx(`oauth:state:${state}`, 600, 'google');

    const params = new URLSearchParams({
      client_id: this.googleClientId,
      redirect_uri: this.googleRedirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'offline',
      prompt: 'consent'
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async handleGoogleCallback(code: string) {
    try {
      const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
        code,
        client_id: this.googleClientId,
        client_secret: this.googleClientSecret,
        redirect_uri: this.googleRedirectUri,
        grant_type: 'authorization_code'
      });

      const { access_token } = tokenResponse.data;

      const userInfoResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` }
      });

      const { email, given_name, family_name, id: googleId } = userInfoResponse.data;

      let user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() }
      });

      if (!user) {
        user = await this.createOAuthUser({
          email,
          firstName: given_name,
          lastName: family_name,
          provider: 'google',
          providerId: googleId
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { 
          lastLoginAt: new Date(),
          emailVerified: true
        }
      });

      const tokens = await this.tokenService.generateTokens(user.id);

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          accountType: user.accountType
        },
        tokens
      };
    } catch (error) {
      throw new ApiError(500, 'Google OAuth failed');
    }
  }

  async getFacebookAuthUrl(): Promise<string> {
    const state = crypto.randomBytes(32).toString('hex');
    
    await redisClient.setEx(`oauth:state:${state}`, 600, 'facebook');

    const params = new URLSearchParams({
      client_id: this.facebookAppId,
      redirect_uri: this.facebookRedirectUri,
      state,
      scope: 'email,public_profile'
    });

    return `https://www.facebook.com/v12.0/dialog/oauth?${params.toString()}`;
  }

  async handleFacebookCallback(code: string) {
    try {
      const tokenResponse = await axios.get('https://graph.facebook.com/v12.0/oauth/access_token', {
        params: {
          client_id: this.facebookAppId,
          client_secret: this.facebookAppSecret,
          redirect_uri: this.facebookRedirectUri,
          code
        }
      });

      const { access_token } = tokenResponse.data;

      const userInfoResponse = await axios.get('https://graph.facebook.com/me', {
        params: {
          fields: 'id,email,first_name,last_name',
          access_token
        }
      });

      const { email, first_name, last_name, id: facebookId } = userInfoResponse.data;

      let user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() }
      });

      if (!user) {
        user = await this.createOAuthUser({
          email,
          firstName: first_name,
          lastName: last_name,
          provider: 'facebook',
          providerId: facebookId
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { 
          lastLoginAt: new Date(),
          emailVerified: true
        }
      });

      const tokens = await this.tokenService.generateTokens(user.id);

      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          accountType: user.accountType
        },
        tokens
      };
    } catch (error) {
      throw new ApiError(500, 'Facebook OAuth failed');
    }
  }

  private async createOAuthUser(data: {
    email: string;
    firstName: string;
    lastName: string;
    provider: string;
    providerId: string;
  }) {
    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash: crypto.randomBytes(32).toString('hex'),
        firstName: data.firstName,
        lastName: data.lastName,
        accountType: 'CLIENT',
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
}
