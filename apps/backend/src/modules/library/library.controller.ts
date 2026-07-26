import { Controller, Get } from "@nestjs/common";
import { LibraryService } from "./library.service";

@Controller('api/library')
export class LibraryController {
    constructor(private readonly libraryService: LibraryService) {
    }

    @Get('home')
    getHome() {
        return this.libraryService.getHome();
    }
}
