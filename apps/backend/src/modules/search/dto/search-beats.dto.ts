import { IsInt, IsOptional, IsString, Max, Min, MaxLength } from "class-validator";
import { Type } from "class-transformer";

export class SearchBeatsDto {
    @IsString()
    @MaxLength(150)
    artist: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(40)
    @Max(220)
    bpm?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    @Max(20)
    bpmTolerance?: number = 3;

    @IsOptional()
    @IsString()
    @MaxLength(10)
    musicKey?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(5)
    @Max(50)
    limit?: number = 20;
}
