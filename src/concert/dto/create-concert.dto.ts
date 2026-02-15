import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateConcertDto {
  @IsString()
  @MaxLength(255)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  @Min(1)
  totalSeats: number;
}
