import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from 'src/users/users.service';
import { SignupDto } from './dtos';
import { User } from 'src/users/entities/user.entity';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: UsersService;
  const dto: SignupDto = { email: 'test@example.com', password: 'password123' };
  const existingUser = {
    id: 'fake-uuid-value',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;
  const expectedTokens = { access_token: 'at', refresh_token: 'rt' };
  const userId = existingUser.id;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findOneBy: jest.fn(),
            create: jest.fn(),
            findOneWithPassword: jest.fn(),
            findOneWithHashedRt: jest.fn(),
            update: jest.fn(),
          }
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
          }
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(),
          }
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get<UsersService>(UsersService);
  });

  describe('localSignup', () => {
    const newUser: User ={
      id: 'fake-uuid-value',
      email: 'test@example.com',
      password: 'kadnflna;kf',
      hashedRt: 'kandflknida',
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    it('should throw ConflictException if user exists.', async () => {
      jest.spyOn(usersService, 'findOneBy').mockResolvedValue(existingUser);

      await expect(authService.localSignup(dto)).rejects.toThrow(
        new ConflictException('Email already exists!')
      );

      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('should create user and return tokens if user is unique.', async () => {
      jest.spyOn(usersService, 'findOneBy').mockResolvedValue(null);
      jest.spyOn(usersService, 'create').mockResolvedValue(newUser);
      
      jest.spyOn(authService, 'updateTokens').mockResolvedValue(expectedTokens);

      const result = await authService.localSignup(dto);

      expect(result).toEqual(expectedTokens);
      expect(usersService.create).toHaveBeenCalled();
    });
  });

  describe('localSignin', () => {
    const userWithPassword = {
      ...existingUser,
      password: 'fake-password',
    }

    it('should return ForbiddenException if invalid credentials.', async () => {
      jest.spyOn(usersService, 'findOneWithPassword').mockResolvedValue(null);

      await expect(authService.localSignin(dto)).rejects.toThrow(
        new ForbiddenException('Invalid Credentaials!')
      );
    });

    it('should return ForbiddenException if password is invalid.', async () => {
      jest.spyOn(usersService, 'findOneWithPassword').mockResolvedValueOnce(userWithPassword);
      jest.spyOn(authService, 'verifyHash').mockResolvedValue(false);
      await expect(authService.localSignin(dto)).rejects.toThrow(
        new ForbiddenException('Password is incorrect!')
      );
    });

    it('should return new tokens if password matches.', async () => {
      jest.spyOn(usersService, 'findOneWithPassword').mockResolvedValueOnce(userWithPassword);
      jest.spyOn(authService, 'verifyHash').mockResolvedValue(true);
      jest.spyOn(authService, 'updateTokens').mockResolvedValue(expectedTokens);

      const result = await authService.localSignin(dto);
      expect(result).toEqual(expectedTokens);
    });
  });

  describe('logout', () => {
    const userWithHashedRt = {
      ...existingUser, 
      hashedRt: '',
    }

    it('returns NotFoundException if user does not exists.', async () => {
      jest.spyOn(usersService, 'findOneWithHashedRt').mockResolvedValue(null);

      await expect(authService.logout(userId)).rejects.toThrow(
        new NotFoundException('User not found!') 
      );
    });

    it('should return NotFoundException if hashedRt is null', async () => {
      jest.spyOn(usersService, 'findOneWithHashedRt').mockResolvedValue(userWithHashedRt);

      await expect(authService.logout(userId)).rejects.toThrow(
        new NotFoundException('User is logged out!')
      );
    });

    it('should find hashed refresh token in db and change it to null', async () => {
      userWithHashedRt.hashedRt = 'fake-hashedRt';
      jest.spyOn(usersService, 'findOneWithHashedRt').mockResolvedValue(userWithHashedRt);

      const result = await authService.logout(userId);
      expect(result).toEqual({ success: true });
      expect(usersService.update).toHaveBeenCalledWith(userId, { hashedRt: '' });
    });
  });
});
