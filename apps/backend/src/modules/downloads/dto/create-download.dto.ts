import { IsIn, IsString } from "class-validator";

export class CreateDownloadDto {
    @IsString()
    beatId: string;

    @IsIn(['mp3', 'wav', 'both'])
    format: 'mp3' | 'wav' | 'both';
}
