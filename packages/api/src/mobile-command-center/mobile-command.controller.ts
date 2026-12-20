import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { MobileCommandService } from './mobile-command.service';
import { MobileDiscordService } from './mobile-discord.service';

interface AuthUser {
  id: string;
  email: string;
  role: string;
}

class MobileCommandDto {
  command!: string;
  source!: string;
  confirm_token?: string;
}

class MobileApprovalDecisionDto {
  decision!: 'approve' | 'reject';
  note?: string;
}

class MobileDiscordPostDto {
  channelId!: string;
  content!: string;
}

@Controller('v1/mobile')
@UseGuards(JwtAuthGuard)
export class MobileCommandController {
  constructor(
    private readonly mobile: MobileCommandService,
    private readonly discord: MobileDiscordService,
  ) {}

  @Get('status')
  status(@CurrentUser() user: AuthUser) {
    return this.mobile.getStatus(user.id);
  }

  @Post('command')
  command(@CurrentUser() user: AuthUser, @Body() body: MobileCommandDto) {
    return this.mobile.runCommand(
      user.id,
      body.command,
      body.source,
      body.confirm_token,
    );
  }

  @Post('approvals/:id/decision')
  approvalDecision(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: MobileApprovalDecisionDto,
  ) {
    return this.mobile.decideApproval(user.id, id, body.decision, body.note);
  }

  @Get('discord/channels')
  discordChannels() {
    return this.discord.listChannels();
  }

  @Get('discord/messages')
  discordMessages(
    @Query('channelId') channelId: string,
    @Query('limit') limit?: string,
  ) {
    return this.discord.listMessages(
      channelId,
      limit ? Number.parseInt(limit, 10) : undefined,
    );
  }

  @Post('discord/messages')
  discordPost(@Body() body: MobileDiscordPostDto) {
    return this.discord.postMessage(body.channelId, body.content);
  }
}