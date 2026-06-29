import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Note } from '../entities/note.entity';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(Note)
    private readonly noteRepository: Repository<Note>,
  ) {}

  async create(ownerId: string, dto: CreateNoteDto): Promise<Note> {
    const note = this.noteRepository.create({
      title: dto.title,
      content: dto.content,
      ownerId,
    });
    return this.noteRepository.save(note);
  }

  async findAllByUser(ownerId: string): Promise<Note[]> {
    return this.noteRepository.find({
      where: { ownerId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, ownerId: string): Promise<Note> {
    const note = await this.noteRepository.findOne({
      where: { id },
    });

    if (!note) {
      throw new NotFoundException('Note not found');
    }

    if (note.ownerId !== ownerId) {
      throw new NotFoundException('Note not found');
    }

    return note;
  }

  async update(
    id: string,
    ownerId: string,
    dto: UpdateNoteDto,
  ): Promise<Note> {
    const note = await this.findOne(id, ownerId);

    Object.assign(note, dto);
    return this.noteRepository.save(note);
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const note = await this.findOne(id, ownerId);
    await this.noteRepository.remove(note);
  }
}
