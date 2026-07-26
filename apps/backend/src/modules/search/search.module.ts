import {Module} from "@nestjs/common";
import {SearchController} from "./search.controller";
import {SearchService} from "./search.service";
import {YtDlpSearchService} from "./ytdlp-search.service";
import {TitleParserService} from "./title-parser.service";

@Module({
    controllers: [SearchController],
    providers: [SearchService, YtDlpSearchService, TitleParserService],
    exports: [TitleParserService],
})
export class SearchModule {
}
