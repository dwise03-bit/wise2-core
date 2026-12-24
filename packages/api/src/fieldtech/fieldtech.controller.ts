import { Body, Controller, Get, Param, Patch, Post, Put, UseGuards, Query } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FieldtechService } from './fieldtech.service';
import { CreateJobDto, EquipmentDto, ReadingDto, ReportDto, UpdateJobDto } from './dto/fieldtech.dto';

interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
}

/**
 * WISE² Field Tech Android backend (spec §19). Jobs and related records are limited
 * to the assigned technician. No TenantGuard dependency, unlike revenue-os/service-jobs.
 */
@Controller('fieldtech')
@UseGuards(JwtAuthGuard)
export class FieldtechController {
  constructor(private readonly fieldtech: FieldtechService) {}

  @Get('jobs')
  getJobs(@CurrentUser() user: AuthenticatedUser) {
    return this.fieldtech.getJobs(user.id);
  }

  @Get('jobs/today')
  getTodaysJobs(@CurrentUser() user: AuthenticatedUser) {
    return this.fieldtech.getTodaysJobs(user.id);
  }

  @Get('jobs/:id')
  getJob(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.fieldtech.getJob(user.id, id);
  }

  @Post('jobs')
  createJob(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateJobDto) {
    return this.fieldtech.createJob(user.id, dto);
  }

  @Patch('jobs/:id')
  updateJob(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateJobDto) {
    return this.fieldtech.updateJob(user.id, id, dto);
  }

  @Get('equipment/:id')
  getEquipment(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.fieldtech.getEquipment(user.id, id);
  }

  @Post('equipment')
  createEquipment(@CurrentUser() user: AuthenticatedUser, @Body() dto: EquipmentDto) {
    return this.fieldtech.createEquipment(user.id, dto);
  }

  @Get('equipment/:id/history')
  getServiceHistory(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.fieldtech.getServiceHistory(user.id, id);
  }

  @Get('readings')
  getReadings(@CurrentUser() user: AuthenticatedUser, @Query('jobId') jobId: string) {
    return this.fieldtech.getReadings(user.id, jobId);
  }

  @Post('readings')
  submitReading(@CurrentUser() user: AuthenticatedUser, @Body() dto: ReadingDto) {
    return this.fieldtech.submitReading(user.id, dto);
  }

  @Get('reports/:jobId')
  getReport(@CurrentUser() user: AuthenticatedUser, @Param('jobId') jobId: string) {
    return this.fieldtech.getReport(user.id, jobId);
  }

  @Put('reports/:jobId')
  saveReport(
    @CurrentUser() user: AuthenticatedUser,
    @Param('jobId') jobId: string,
    @Body() dto: ReportDto,
  ) {
    return this.fieldtech.saveReport(user.id, jobId, dto);
  }

  @Post('reports/:jobId/finalize')
  finalizeReport(@CurrentUser() user: AuthenticatedUser, @Param('jobId') jobId: string) {
    return this.fieldtech.finalizeReport(user.id, jobId);
  }
}

/** Unauthenticated: the app must be able to check for updates before/without a session. */
@Controller('fieldtech/public')
export class FieldtechPublicController {
  constructor(private readonly fieldtech: FieldtechService) {}

  @Get('releases/latest')
  getLatestRelease() {
    return this.fieldtech.getLatestRelease();
  }
}