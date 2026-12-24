import { BadRequestException } from '@nestjs/common';
import { assertJobStatusTransition } from './job-transitions';

describe('job-transitions', () => {
  it('allows technician progression', () => {
    expect(() => assertJobStatusTransition('DISPATCHED', 'EN_ROUTE')).not.toThrow();
    expect(() => assertJobStatusTransition('ON_SITE', 'DIAGNOSING')).not.toThrow();
    expect(() => assertJobStatusTransition('DIAGNOSING', 'QUOTED')).not.toThrow();
  });

  it('blocks invalid transitions', () => {
    expect(() => assertJobStatusTransition('SCHEDULED', 'PAID')).toThrow(BadRequestException);
  });

  it('allows noop', () => {
    expect(() => assertJobStatusTransition('COMPLETED', 'COMPLETED')).not.toThrow();
  });
});