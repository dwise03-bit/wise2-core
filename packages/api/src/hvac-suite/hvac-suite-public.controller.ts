import { Body, Controller, Get, Param, Post, Query, Req, StreamableFile } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { PublicApprovalDto } from './dto/approval.dto';
import { HvacApprovalService } from './services/hvac-approval.service';
import { HvacReportsService } from './services/hvac-reports.service';
import { HvacJobAttachmentsService } from './services/hvac-job-attachments.service';

@Controller('hvac-suite/public')
export class HvacSuitePublicController {
  constructor(
    private readonly approval: HvacApprovalService,
    private readonly reports: HvacReportsService,
    private readonly attachments: HvacJobAttachmentsService,
  ) {}

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('approval/:token')
  getApproval(@Param('token') token: string) {
    return this.approval.getPublicApproval(token);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('approval/:token')
  postApproval(
    @Param('token') token: string,
    @Body() body: PublicApprovalDto,
    @Req() req: Request,
  ) {
    const ip = req.ip || req.headers['x-forwarded-for']?.toString();
    return this.approval.submitPublic(token, body, ip);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('report/:token')
  getReport(@Param('token') token: string) {
    return this.reports.getPublicReport(token);
  }

  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Get('report/:token/attachments/:attachmentId')
  getReportAttachment(
    @Param('token') token: string,
    @Param('attachmentId') attachmentId: string,
    @Query('variant') variant?: string,
  ): Promise<StreamableFile> {
    return this.attachments.getPublicContent(
      token,
      attachmentId,
      variant === 'thumb' ? 'thumb' : 'full',
    );
  }
}
