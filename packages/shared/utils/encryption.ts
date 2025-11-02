import crypto from 'crypto';
import bcrypt from 'bcrypt';

const ALGORITHM = 'aes-256-gcm';
const SALT_ROUNDS = 10;

export const encrypt = (text: string, secretKey: string): string => {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(secretKey, 'salt', 32);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
};

export const decrypt = (encryptedText: string, secretKey: string): string => {
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
  
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const key = crypto.scryptSync(secretKey, 'salt', 32);
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
};

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateSalt = (rounds: number = SALT_ROUNDS): string => {
  return bcrypt.genSaltSync(rounds);
};

export const hashWithSalt = (text: string, salt: string): string => {
  return crypto.createHmac('sha256', salt).update(text).digest('hex');
};

export const generateRandomToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

export const generateSecureToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('base64url');
};

export const md5Hash = (text: string): string => {
  return crypto.createHash('md5').update(text).digest('hex');
};

export const sha256Hash = (text: string): string => {
  return crypto.createHash('sha256').update(text).digest('hex');
};

export const sha512Hash = (text: string): string => {
  return crypto.createHash('sha512').update(text).digest('hex');
};

export const hmacSha256 = (text: string, secret: string): string => {
  return crypto.createHmac('sha256', secret).update(text).digest('hex');
};

export const encryptObject = (obj: any, secretKey: string): string => {
  const jsonString = JSON.stringify(obj);
  return encrypt(jsonString, secretKey);
};

export const decryptObject = <T>(encryptedText: string, secretKey: string): T => {
  const decrypted = decrypt(encryptedText, secretKey);
  return JSON.parse(decrypted);
};

export const generateKeyPair = (): { publicKey: string; privateKey: string } => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },
  });

  return { publicKey, privateKey };
};

export const encryptWithPublicKey = (text: string, publicKey: string): string => {
  const buffer = Buffer.from(text, 'utf8');
  const encrypted = crypto.publicEncrypt(publicKey, buffer);
  return encrypted.toString('base64');
};

export const decryptWithPrivateKey = (encryptedText: string, privateKey: string): string => {
  const buffer = Buffer.from(encryptedText, 'base64');
  const decrypted = crypto.privateDecrypt(privateKey, buffer);
  return decrypted.toString('utf8');
};

export const signData = (data: string, privateKey: string): string => {
  const sign = crypto.createSign('SHA256');
  sign.update(data);
  sign.end();
  return sign.sign(privateKey, 'base64');
};

export const verifySignature = (data: string, signature: string, publicKey: string): boolean => {
  const verify = crypto.createVerify('SHA256');
  verify.update(data);
  verify.end();
  return verify.verify(publicKey, signature, 'base64');
};

export default {
  encrypt,
  decrypt,
  hashPassword,
  comparePassword,
  generateSalt,
  hashWithSalt,
  generateRandomToken,
  generateSecureToken,
  md5Hash,
  sha256Hash,
  sha512Hash,
  hmacSha256,
  encryptObject,
  decryptObject,
  generateKeyPair,
  encryptWithPublicKey,
  decryptWithPrivateKey,
  signData,
  verifySignature,
};
