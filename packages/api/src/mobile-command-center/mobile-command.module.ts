import { Module } from '@nestjs/common';
import { APIManagerModule } from '../config/api-manager.module';
import { MobileApprovalStore } from './mobile-approval.store';
import { MobileCommandController } from './mobile-command.controller';
import { MobileCommandService } from './mobile-command.service';
import { MobileDiscordService } from './mobile-discord.service';
import { VoiceMobileController } from './voice-mobile.controller';

@Module({
  imports: [APIManagerModule],
  controllers: [MobileCommandController, VoiceMobileController],
  providers: [
    MobileCommandService,
    MobileDiscordService,
    MobileApprovalStore,
  ],
  exports: [MobileCommandService],
})
export class MobileCommandModule {}