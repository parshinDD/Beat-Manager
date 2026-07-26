import { Controller, Get, Query } from "@nestjs/common";
import { SearchService } from "./search.service";
import { SearchBeatsDto } from "./dto/search-beats.dto";

@Controller('api/search')
export class SearchController {
    constructor(private readonly searchService: SearchService) {
    }

    @Get()
    async search(@Query() dto: SearchBeatsDto) {
        const beats = await this.searchService.search(dto);
        return {count: beats.length, beats};
    }
}
