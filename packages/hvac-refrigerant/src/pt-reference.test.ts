import { describe, expect, it } from 'vitest';
import {
  bubbleSaturationF,
  dewSaturationF,
  subcoolingF,
  superheatF,
} from './index';

function near(
  result: { value: number | null },
  target: number,
  tolerance: number,
) {
  expect(result.value).not.toBeNull();
  expect(result.value!).toBeGreaterThanOrEqual(target - tolerance);
  expect(result.value!).toBeLessThanOrEqual(target + tolerance);
}

describe('CoolProp-backed PT reference points', () => {
  it('R-410A dew/bubble at field pressures', () => {
    near(dewSaturationF('R-410A', 118), 39.8, 0.3);
    near(bubbleSaturationF('R-410A', 350), 106.7, 0.3);
    near(bubbleSaturationF('R-410A', 450), 125.3, 0.3);
  });

  it('R-32 dew', () => {
    near(dewSaturationF('R-32', 120), 39.6, 0.3);
  });

  it('R-22 and R-134a dew', () => {
    near(dewSaturationF('R-22', 70), 41.0, 0.3);
    near(dewSaturationF('R-134a', 35), 40.0, 0.3);
  });

  it('R-454B dew/bubble glide at 118 psig', () => {
    near(dewSaturationF('R-454B', 118), 44.9, 0.5);
    near(bubbleSaturationF('R-454B', 118), 42.2, 0.5);
  });

  it('superheat and subcooling from dew/bubble', () => {
    near(superheatF('R-410A', 118, 55), 15.2, 0.3);
    near(subcoolingF('R-410A', 350, 95), 11.7, 0.3);
    near(subcoolingF('R-32', 330, 92), 8.9, 0.3);
  });

  it('does not extrapolate', () => {
    expect(dewSaturationF('R-410A', 5).value).toBeNull();
    expect(dewSaturationF('R-410A', 5).reason).toBe('pressure_out_of_range');
    expect(dewSaturationF('R-410A', Number.NaN).reason).toBe('pressure_not_finite');
    expect(dewSaturationF('R-999', 118).reason).toBe('unknown_refrigerant');
  });
});

describe('legacy wrong-table guard (must not match old approximations)', () => {
  it('R-410A old dew at 118 was 41.0 °F', () => {
    const next = dewSaturationF('R-410A', 118).value;
    expect(next).not.toBe(41.0);
  });

  it('R-410A old bubble at 350 was 113.0 °F', () => {
    const next = bubbleSaturationF('R-410A', 350).value;
    expect(next).not.toBe(113.0);
  });
});