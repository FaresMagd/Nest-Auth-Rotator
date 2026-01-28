import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignupDto } from './dtos';
import { GetCurrentUser, Public } from '../common/decorators';
import { RtGuard } from '../common/guards';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @HttpCode(HttpStatus.CREATED)
  @Post('local/signup')
  localSignup(@Body() dto: SignupDto) {
    return this.authService.localSignup(dto);
  }
  
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('local/signin')
  localSignin(@Body() dto: SignupDto) {
    return this.authService.localSignin(dto);
  }
  
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  logout(@GetCurrentUser('sub') userId: string) {
    return this.authService.logout(userId);
  }
  
  @Public()
  @HttpCode(HttpStatus.OK)
  @UseGuards(RtGuard)
  @Post('refresh')
  refreshTokens(
    @GetCurrentUser('sub') userId: string,
    @GetCurrentUser('refreshToken') rt: string
  ) {
    return this.authService.refreshTokens(userId, rt);
  }
}
