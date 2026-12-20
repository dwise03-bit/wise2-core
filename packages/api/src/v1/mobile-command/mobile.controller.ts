import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../../auth/jwt.guard';
import { MobileCommandService, type MobileCommandSource } from './mobile-command.service';
import { MobileDiscordService } from './mobile-discord.service';
import { MobileStatusService } from './mobile-status.service';
import { VoiceCommandService, type VoiceSource } from './voice-command.service';
import { VoiceAssistantClient } from './voice-assistant.client';

class MobileCommandDto {
  @IsString()
  @MinLength(1)
  command!: string;

  @IsIn(['razr', 'iphone', 'watch-ultra-3'])
  source!: MobileCommandSource;

  @IsOptional()
  @IsBoolean()
  confirm?: boolean;
}

class ApprovalDecisionDto {
  @IsIn(['approve', 'reject'])
  decision!: 'approve' | 'reject';
}

class MobileDiscordPostDto {
  @IsString()
  @MinLength(1)
  channelId!: string;

  @IsString()
  @MinLength(1)
  content!: string;
}

class MobileVoiceDto {
  @IsOptional()
  @IsString()
  transcript?: string;

  @IsOptional()
  @IsString()
  audioBase64?: string;

  @IsIn(['razr', 'iphone', 'watch-ultra-3', 'ios'])
  source!: VoiceSource;

  @IsOptional()
  confirm_token?: string | null;
}

@Controller('v1/mobile')
@UseGuards(JwtAuthGuard)
export class MobileController {
  constructor(
    private readonly statusService: MobileStatusService,
    private readonly commandService: MobileCommandService,
    private readonly discord: MobileDiscordService,
    private readonly voice: VoiceCommandService,
    private readonly voiceAssistant: VoiceAssistantClient,
  ) {}

  @Get('status')
  @HttpCode(200)
  getStatus(@Req() req: { user: { id: string } }) {
    return this.statusService.getStatus(req.user.id);
  }

  @Post('command')
  @HttpCode(200)
  postCommand(@Req() req: { user: { id: string; email?: string; role?: string } }, @Body() body: MobileCommandDto) {
    return this.commandService.submitCommand({
      user: req.user,
      command: body.command,
      source: body.source,
      confirm: body.confirm,
    });
  }

  @Post('approvals/:id/decision')
  @HttpCode(200)
  decideApproval(
    @Param('id') id: string,
    @Req() req: { user: { id: string; email?: string; role?: string } },
    @Body() body: ApprovalDecisionDto,
  ) {
    return this.commandService.decideApproval({
      approvalId: id,
      userId: req.user.id,
      decision: body.decision,
      user: req.user,
    });
  }

  @Get('discord/channels')
  @HttpCode(200)
  discordChannels() {
    return this.discord.listChannels();
  }

  @Get('discord/messages')
  @HttpCode(200)
  discordMessages(@Query('channelId') channelId: string, @Query('limit') limit?: string) {
    const parsed = limit ? Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100) : 25;
    return this.discord.fetchMessages(channelId, parsed);
  }

  @Post('discord/messages')
  @HttpCode(200)
  discordPost(@Body() body: MobileDiscordPostDto) {
    return this.discord.postMessage(body.channelId, body.content);
  }

  @Post('voice')
  @HttpCode(200)
  async mobileVoice(
    @Req() req: { user: { id: string } },
    @Body() body: MobileVoiceDto,
  ) {
    let transcript = body.transcript?.trim() ?? '';
    if (!transcript && body.audioBase64) {
      transcript = (await this.voiceAssistant.transcribeBase64(body.audioBase64)) ?? '';
    }
    return this.voice.execute(
      req.user.id,
      {
        transcript,
        source: body.source === 'iphone' ? 'ios' : body.source,
        speak: false,
        voice: 'am_michael',
        speed: 1,
        confirm_token: body.confirm_token ?? null,
      },
      '/api/v1/mobile/voice',
    );
  }
}