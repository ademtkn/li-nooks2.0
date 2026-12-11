import { Module } from "@nestjs/common";
import { BooksModule } from "../books/books.module";
import { KidsModule } from "../kids/kids.module";
import { AssignmentsController } from "./assignments.controller";
import { AssignmentsService } from "./assignments.service";

@Module({
  imports: [BooksModule, KidsModule],
  controllers: [AssignmentsController],
  providers: [AssignmentsService],
})
export class AssignmentsModule {}
