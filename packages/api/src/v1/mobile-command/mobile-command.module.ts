import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { ConfirmTokenStore } from './confirm-token.store';
import { KokoroTtsClient } from './kokoro-tts.client';
import { MobileApprovalStore } from './mobile-approval.store';
import { MobileCommandService } from './mobile-command.service';
import { MobileControlBridgeClient } from './mobile-control-bridge.client';
import { MobileControlRelayClient } from './mobile-control-relay.client';
import { MobileController } from './mobile.controller';
import { MobileDiscordService } from './mobile-discord.service';
import { MobileRelaySigningService } from './mobile-relay-signing.service';
import { MobileStatusService } from './mobile-status.service';
import { TtsPlaybackStore } from './tts-playback.store';
import { VoiceAssistantClient } from './voice-assistant.client';
import { VoiceCommandMapService } from './voice-command-map.service';
import { VoiceCommandService } from './voice-command.service';
import { VoicePlatformController } from './voice-platform.controller';

@Module({
  imports: [AuthModule],
  controllers: [MobileController, VoicePlatformController],
  providers: [
    VoiceCommandMapService,
    ConfirmTokenStore,
    MobileApprovalStore,
    MobileControlBridgeClient,
    MobileControlRelayClient,
    MobileRelaySigningService,
    MobileStatusService,
    MobileDiscordService,
    MobileCommandService,
    VoiceCommandService,
    KokoroTtsClient,
    TtsPlaybackStore,
    VoiceAssistantClient,
  ],
  exports: [MobileCommandService, VoiceCommandService, VoiceCommandMapService],
})
export class MobileCommandModule {}