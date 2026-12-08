import { Module } from "@nestjs/common";
import { KidsModule } from "../kids/kids.module";
import { BooksController } from "./books.controller";
import { BooksRepo } from "./books.repo";
import { BooksService } from "./books.service";

@Module({
  imports: [KidsModule],
  controllers: [BooksController],
  providers: [BooksRepo, BooksService],
  exports: [BooksService],
})
export class BooksModule {}
