import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class UpdateConcertDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  totalSeats?: number;
}
