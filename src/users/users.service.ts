import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as argon2 from 'argon2';
import { SignupDto } from 'src/auth/dtos/signup.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private usersRepository: Repository<User>) {}

  async create(dto: SignupDto) {
    try {
      const hashedPassword = await this.hashData(dto.password);
      const newUser = this.usersRepository.create({
        email: dto.email,
        password: hashedPassword
      });
      
      return await this.usersRepository.save(newUser);
    } catch(error) {
      throw new InternalServerErrorException('Error creating user!');
    }
  }

  async findOneBy(attrs: Partial<User>): Promise<User | null> {
    return await this.usersRepository.findOneBy(attrs);
  }

  async findOneWithPassword(email: string): Promise<User | null> {
  return await this.usersRepository
    .createQueryBuilder('user')
    .addSelect('user.password')
    .where('user.email = :email', { email })
    .getOne();
}

async findOneWithHashedRt(userId: string): Promise<User | null> {
  return await this.usersRepository
    .createQueryBuilder('user')
    .addSelect('user.hashedRt')
    .where('user.id = :userId', { userId })
    .getOne();
}

  async update(id: string, attrs: Partial<User>): Promise<User | null> {
    const user = await this.findOneBy({ id: id });
    if (!user) throw new NotFoundException('User not found!');

    Object.assign(user, attrs);
    return await this.usersRepository.save(user);
  }

  async getProfile(id: string): Promise<User> {
    const user = await this.findOneBy({ id: id });
    if (!user) {
      throw new NotFoundException('User not found!');
    }
  return user;
}

  private async hashData(data: string): Promise<string> {
    return argon2.hash(data);
  }
}
