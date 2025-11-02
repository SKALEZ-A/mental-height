import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { TokenService } from '../services/token.service';
import { TwoFactorService } from '../services/twoFactor.service';
import { Web3Service } from '../services/web3.service';
import { OAuthService } from '../services/oauth.service';
import { SessionService } from '../services/session.service';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

export class AuthController {
  private authService: AuthService;
  private tokenService: TokenService;
  private twoFactorService: TwoFactorService;
  private web3Service: Web3Service;
  private oauthService: OAuthService;
  private sessionService: SessionService;

  constructor() {
    this.authService = new AuthService();
    this.tokenService = new TokenService();
    this.twoFactorService = new TwoFactorService();
    this.web3Service = new Web3Service();
    this.oauthService = new OAuthService();
    this.sessionService = new SessionService();
  }

  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, firstName, lastName, accountType, phoneNumber } = req.body;
      
      const result = await this.authService.register({
        email,
        password,
        firstName,
        lastName,
        accountType,
        phoneNumber
      });

      logger.info(`User registered: ${email}`);
      
      res.status(201).json({
        success: true,
        data: result,
        message: 'Registration successful. Please verify your email.'
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, rememberMe } = req.body;
      const ipAddress = req.ip;
      const userAgent = req.get('user-agent');

      const result = await this.authService.login({
        email,
        password,
        rememberMe,
        ipAddress,
        userAgent
      });

      if (result.requiresTwoFactor) {
        return res.json({
          success: true,
          data: { requiresTwoFactor: true, tempToken: result.tempToken }
        });
      }

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (token) {
        await this.tokenService.revokeToken(token);
      }

      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  refreshToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = req.body;

      const result = await this.tokenService.refreshAccessToken(refreshToken);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token } = req.body;

      await this.authService.verifyEmail(token);

      res.json({
        success: true,
        message: 'Email verified successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  resendVerification = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;

      await this.authService.resendVerificationEmail(email);

      res.json({
        success: true,
        message: 'Verification email sent'
      });
    } catch (error) {
      next(error);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;

      await this.authService.forgotPassword(email);

      res.json({
        success: true,
        message: 'Password reset instructions sent to your email'
      });
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, newPassword } = req.body;

      await this.authService.resetPassword(token, newPassword);

      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.authService.changePassword(userId, currentPassword, newPassword);

      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  enableTwoFactor = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const result = await this.twoFactorService.enable(userId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  verifyTwoFactor = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tempToken, code } = req.body;

      const result = await this.twoFactorService.verify(tempToken, code);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  disableTwoFactor = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const { password } = req.body;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.twoFactorService.disable(userId, password);

      res.json({
        success: true,
        message: 'Two-factor authentication disabled'
      });
    } catch (error) {
      next(error);
    }
  };

  googleOAuth = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authUrl = await this.oauthService.getGoogleAuthUrl();
      res.redirect(authUrl);
    } catch (error) {
      next(error);
    }
  };

  googleOAuthCallback = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code } = req.query;

      const result = await this.oauthService.handleGoogleCallback(code as string);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  facebookOAuth = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authUrl = await this.oauthService.getFacebookAuthUrl();
      res.redirect(authUrl);
    } catch (error) {
      next(error);
    }
  };

  facebookOAuthCallback = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code } = req.query;

      const result = await this.oauthService.handleFacebookCallback(code as string);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  getWeb3Nonce = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { address } = req.body;

      const nonce = await this.web3Service.generateNonce(address);

      res.json({
        success: true,
        data: { nonce }
      });
    } catch (error) {
      next(error);
    }
  };

  verifyWeb3Signature = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { address, signature } = req.body;

      const result = await this.web3Service.verifySignature(address, signature);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  getSessions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      const sessions = await this.sessionService.getUserSessions(userId);

      res.json({
        success: true,
        data: sessions
      });
    } catch (error) {
      next(error);
    }
  };

  revokeSession = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const { sessionId } = req.params;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.sessionService.revokeSession(userId, sessionId);

      res.json({
        success: true,
        message: 'Session revoked successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  revokeAllSessions = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        throw new ApiError(401, 'Unauthorized');
      }

      await this.sessionService.revokeAllSessions(userId);

      res.json({
        success: true,
        message: 'All sessions revoked successfully'
      });
    } catch (error) {
      next(error);
    }
  };
}
