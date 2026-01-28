import { Controller, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/common/guards';
import { UsersService } from './users.service';
import { GetCurrentUser } from 'src/common/decorators';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @UseGuards(AtGuard)
  @Post('profile')
  async getProfile(@GetCurrentUser('sub') userId: string) {
    return this.usersService.getProfile(userId);
  }
}
