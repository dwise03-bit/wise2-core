import { describe, expect, it } from 'vitest';
import {
  HVAC_CONTRACTOR_OS_PATH,
  HVAC_FIELD_TECH_CANONICAL,
  HVAC_OVERVIEW_PATH,
  HVAC_WISESPEC_CANONICAL,
  navItemForPath,
} from './routes';

describe('navItemForPath', () => {
  it('maps canonical HVAC platform paths', () => {
    expect(navItemForPath('/hvac/')).toBe('wisespec');
    expect(navItemForPath('/hvac')).toBe('wisespec');
    expect(navItemForPath('/hvac/wisespec/assets/app.js')).toBe('wisespec');
    expect(navItemForPath(HVAC_OVERVIEW_PATH)).toBe('overview');
    expect(navItemForPath(HVAC_FIELD_TECH_CANONICAL)).toBe('field-tech');
    expect(navItemForPath(HVAC_CONTRACTOR_OS_PATH)).toBe('contractor-os');
    expect(navItemForPath('/case-studies/hvac')).toBe('case-study');
    expect(navItemForPath('/fieldtech-command')).toBe('command');
    expect(navItemForPath('/fieldtech')).toBe('downloads');
    expect(navItemForPath('/downloads/fieldtech')).toBe('downloads');
  });

  it('returns null outside the HVAC nav surface', () => {
    expect(navItemForPath('/')).toBe(null);
    expect(navItemForPath('/contact')).toBe(null);
  });
});

describe('HVAC_WISESPEC_CANONICAL', () => {
  it('matches static WiseSpec base', () => {
    expect(HVAC_WISESPEC_CANONICAL).toBe('/hvac/');
  });
});