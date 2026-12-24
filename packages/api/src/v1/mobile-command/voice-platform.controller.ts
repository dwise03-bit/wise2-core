import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Response } from 'express';
import { JwtAuthGuard } from '../../auth/jwt.guard';
import { KokoroTtsClient } from './kokoro-tts.client';
import { TtsPlaybackStore } from './tts-playback.store';
import { VoiceCommandService, type VoiceSource } from './voice-command.service';

class VoiceCommandDto {
  @IsString()
  @MinLength(1)
  transcript!: string;

  @IsIn(['watch-ultra-3', 'ios', 'razr'])
  source!: VoiceSource;

  @IsOptional()
  @IsBoolean()
  speak?: boolean;

  @IsOptional()
  @IsString()
  voice?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(2)
  speed?: number;

  @IsOptional()
  confirm_token?: string | null;
}

class VoiceTtsDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  text!: string;

  @IsOptional()
  @IsString()
  voice?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(2)
  speed?: number;

  @IsOptional()
  @IsString()
  lang?: string;
}

@Controller('v1/voice')
@UseGuards(JwtAuthGuard)
export class VoicePlatformController {
  constructor(
    private readonly voiceCommand: VoiceCommandService,
    private readonly kokoro: KokoroTtsClient,
    private readonly playback: TtsPlaybackStore,
  ) {}

  @Post('command')
  @HttpCode(200)
  postCommand(@Req() req: { user: { id: string } }, @Body() body: VoiceCommandDto) {
    return this.voiceCommand.execute(req.user.id, {
      transcript: body.transcript,
      source: body.source,
      speak: body.speak ?? false,
      voice: body.voice ?? 'am_michael',
      speed: body.speed ?? 1.0,
      confirm_token: body.confirm_token ?? null,
    });
  }

  @Post('tts')
  @HttpCode(200)
  @Header('Content-Type', 'audio/wav')
  async synthesize(@Body() body: VoiceTtsDto, @Res() res: Response) {
    const result = await this.kokoro.synthesize({
      text: body.text,
      voice: body.voice ?? 'am_michael',
      speed: body.speed ?? 1.0,
      lang: body.lang ?? 'en-us',
    });
    if (!result.ok) {
      throw new BadRequestException(result.message);
    }
    res.setHeader('Content-Type', result.contentType);
    res.send(result.data);
  }

  @Get('voices')
  @HttpCode(200)
  async listVoices() {
    const result = await this.kokoro.listVoices();
    if (!result.ok) {
      throw new BadRequestException(result.message);
    }
    return result.data;
  }

  @Get('playback/:id')
  @HttpCode(200)
  async playbackWav(@Param('id') id: string, @Res() res: Response) {
    const blob = this.playback.get(id);
    if (!blob) {
      throw new NotFoundException('Playback expired or not found');
    }
    res.setHeader('Content-Type', blob.contentType);
    res.send(blob.data);
  }
}