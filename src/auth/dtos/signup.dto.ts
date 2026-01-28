import { IsEmail, IsEmpty, IsNotEmpty, IsString, MinLength } from "class-validator";

export class SignupDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Password should be at least 8 characters' })
  password: string;
}