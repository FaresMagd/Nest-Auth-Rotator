import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UsersService } from 'src/users/users.service';
import { SignupDto } from './dtos/signup.dto';
import { JwtPayload, Tokens } from './types';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async localSignup(dto: SignupDto): Promise<Tokens> {
    const existingUser = await this.usersService.findOneBy({ email: dto.email });

    if(existingUser) {
      throw new ConflictException('Email already exists!');
    }

    const newUser = await this.usersService.create(dto);
    const tokens = await this.updateTokens(newUser.id, newUser.email);
    return tokens;
  }
 
  async localSignin(dto: SignupDto): Promise<Tokens> {
    const user = await this.usersService.findOneWithPassword(dto.email);
    if(!user) {
      throw new ForbiddenException('Invalid Credentaials!');
    }

    const passwordMatches = await this.verifyHash(user.password, dto.password);
    if(!passwordMatches){
      throw new ForbiddenException('Password is incorrect!');
    }
    
    const tokens = await this.updateTokens(user.id, user.email);
    return tokens;
  }

  async logout(userId: string) {
    const user = await this.usersService.findOneWithHashedRt(userId);
    if(!user) throw new NotFoundException('User not found!');
    if(!user.hashedRt) throw new NotFoundException('User is logged out!');
    
    await this.updateHashedRt(user.id, '');
    return { success: true };
  }

  async refreshTokens(userId: string, refreshToken: string): Promise<Tokens> {
    const user = await this.usersService.findOneWithHashedRt(userId);
    if(!user) throw new NotFoundException('User does not exist!');
    if(!user.hashedRt) throw new NotFoundException('User is logged out!');

    const isVerified = await this.verifyHash(user.hashedRt, refreshToken);
    if(!isVerified) throw new ForbiddenException('Access Denied, You cannot generate new tokens!');

    const tokens = this.updateTokens(userId, user.email);
    return tokens;
  }

  async getTokens(userId: string, email: string): Promise<Tokens> {
    const jwtPayload: JwtPayload = {
      sub: userId,
      email: email,
    }

    const [at, rt] = await Promise.all([
      this.jwtService.signAsync(
        jwtPayload,
        {
          secret: this.configService.getOrThrow<string>('JWT_AT_SECRET'),
          expiresIn: '15m',
        },
      ),
      this.jwtService.signAsync(
        jwtPayload,
        {
          secret: this.configService.getOrThrow<string>('JWT_RT_SECRET'),
          expiresIn: '7d',
        },
      ),
    ]);

    return {
      access_token: at,
      refresh_token: rt,
    };
  }

  async updateTokens(userId: string, email: string): Promise<Tokens> {
    const tokens = await this.getTokens(userId, email);
    const hashedRt = await this.hashData(tokens.refresh_token);
    await this.updateHashedRt(userId, hashedRt);
    return tokens;
  }
  
  async updateHashedRt(userId: string, hashedRt: string) {
    return this.usersService.update(userId, { hashedRt: hashedRt });
  }
  
  async hashData(data: string): Promise<string> {
    return argon2.hash(data);
  }

  async verifyHash(storedHash: string, attempt: string): Promise<boolean> {
    return argon2.verify(storedHash, attempt);
  }
}
