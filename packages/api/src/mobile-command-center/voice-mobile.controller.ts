import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { MobileCommandService } from './mobile-command.service';

interface AuthUser {
  id: string;
  email: string;
  role: string;
}

class VoiceCommandDto {
  transcript!: string;
  source!: 'ios' | 'watch-ultra-3' | string;
  speak?: boolean;
  voice?: string;
  speed?: number;
  confirm_token?: string;
}

class VoiceTtsDto {
  text!: string;
  voice?: string;
  speed?: number;
}

@Controller('v1/voice')
@UseGuards(JwtAuthGuard)
export class VoiceMobileController {
  constructor(private readonly mobile: MobileCommandService) {}

  @Post('command')
  command(@CurrentUser() user: AuthUser, @Body() body: VoiceCommandDto) {
    return this.mobile.runVoiceCommand(
      user.id,
      body.transcript,
      body.source,
      body.confirm_token,
    );
  }

  @Post('tts')
  async tts(@Body() body: VoiceTtsDto, @Res() res: Response) {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    const text = body.text?.trim();
    if (!text) {
      throw new HttpException('text required', HttpStatus.BAD_REQUEST);
    }
    if (!apiKey) {
      throw new HttpException(
        {
          code: 'tts_unavailable',
          message: 'Server TTS unavailable; use on-device speech.',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const voiceId =
      body.voice === 'am_michael'
        ? process.env.ELEVENLABS_VOICE_AM_MICHAEL ??
          process.env.ELEVENLABS_VOICE_ID
        : process.env.ELEVENLABS_VOICE_ID;

    if (!voiceId) {
      throw new HttpException(
        { code: 'voice_not_configured', message: 'Voice not configured' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const speed = body.speed ?? 1.0;
    const elevenResponse = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/wav',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2',
          voice_settings: { stability: 0.45, similarity_boost: 0.8, speed },
        }),
        signal: AbortSignal.timeout(25_000),
      },
    );

    if (!elevenResponse.ok) {
      throw new HttpException(
        { message: 'TTS provider error' },
        HttpStatus.BAD_GATEWAY,
      );
    }

    const buffer = Buffer.from(await elevenResponse.arrayBuffer());
    res.setHeader('Content-Type', 'audio/wav');
    res.send(buffer);
  }
}