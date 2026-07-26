import { IsOptional, IsString } from "class-validator";

export class AddFavoriteDto {
    @IsString()
    beatId: string;

    @IsOptional()
    @IsString()
    playlist?: string;
}
