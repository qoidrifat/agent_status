import { describe, it, expect } from 'vitest';
import { classifyProbeStatus, probeClassToStatus } from './util.js';

// ---------------------------------------------------------------------------
// classifyProbeStatus
// ---------------------------------------------------------------------------

describe('classifyProbeStatus', () => {
  // --- down ---

  it('returns "down" when ok is false (network error / timeout)', () => {
    expect(classifyProbeStatus(false, null)).toBe('down');
    expect(classifyProbeStatus(false, 200)).toBe('down');
  });

  it('returns "down" when statusCode is null (no response)', () => {
    expect(classifyProbeStatus(true, null)).toBe('down');
  });

  // --- serving ---

  it('returns "serving" for 2xx status codes', () => {
    expect(classifyProbeStatus(true, 200)).toBe('serving');
    expect(classifyProbeStatus(true, 201)).toBe('serving');
    expect(classifyProbeStatus(true, 204)).toBe('serving');
    expect(classifyProbeStatus(true, 299)).toBe('serving');
  });

  it('returns "serving" for 3xx status codes (redirects)', () => {
    expect(classifyProbeStatus(true, 301)).toBe('serving');
    expect(classifyProbeStatus(true, 302)).toBe('serving');
    expect(classifyProbeStatus(true, 304)).toBe('serving');
    expect(classifyProbeStatus(true, 399)).toBe('serving');
  });

  // --- auth ---

  it('returns "auth" for 401 (unauthorized)', () => {
    expect(classifyProbeStatus(true, 401)).toBe('auth');
  });

  it('returns "auth" for 403 (forbidden)', () => {
    expect(classifyProbeStatus(true, 403)).toBe('auth');
  });

  it('returns "auth" for 429 (rate limited)', () => {
    expect(classifyProbeStatus(true, 429)).toBe('auth');
  });

  // --- broken ---

  it('returns "broken" for 404 (not found)', () => {
    expect(classifyProbeStatus(true, 404)).toBe('broken');
  });

  it('returns "broken" for 5xx (server errors)', () => {
    expect(classifyProbeStatus(true, 500)).toBe('broken');
    expect(classifyProbeStatus(true, 502)).toBe('broken');
    expect(classifyProbeStatus(true, 503)).toBe('broken');
    expect(classifyProbeStatus(true, 504)).toBe('broken');
  });

  it('returns "broken" for other 4xx codes', () => {
    expect(classifyProbeStatus(true, 400)).toBe('broken');
    expect(classifyProbeStatus(true, 405)).toBe('broken');
    expect(classifyProbeStatus(true, 408)).toBe('broken');
    expect(classifyProbeStatus(true, 409)).toBe('broken');
    expect(classifyProbeStatus(true, 422)).toBe('broken');
    expect(classifyProbeStatus(true, 451)).toBe('broken');
    expect(classifyProbeStatus(true, 499)).toBe('broken');
  });

  // --- edge cases ---

  it('handles boundary at 200 (lowest serving)', () => {
    expect(classifyProbeStatus(true, 200)).toBe('serving');
  });

  it('handles boundary at 400 (first non-serving 4xx)', () => {
    expect(classifyProbeStatus(true, 400)).toBe('broken');
  });

  it('handles unexpected high status codes as broken', () => {
    expect(classifyProbeStatus(true, 600)).toBe('broken');
  });
});

// ---------------------------------------------------------------------------
// probeClassToStatus
// ---------------------------------------------------------------------------

describe('probeClassToStatus', () => {
  // --- serving ---

  it('returns "healthy" when serving with >=99% uptime', () => {
    expect(probeClassToStatus('serving', 100)).toBe('healthy');
    expect(probeClassToStatus('serving', 99.5)).toBe('healthy');
    expect(probeClassToStatus('serving', 99)).toBe('healthy');
  });

  it('returns "degraded" when serving with 90-98.99% uptime', () => {
    expect(probeClassToStatus('serving', 98)).toBe('degraded');
    expect(probeClassToStatus('serving', 95)).toBe('degraded');
    expect(probeClassToStatus('serving', 90)).toBe('degraded');
  });

  it('returns "down" when serving with <90% uptime', () => {
    expect(probeClassToStatus('serving', 89)).toBe('down');
    expect(probeClassToStatus('serving', 50)).toBe('down');
    expect(probeClassToStatus('serving', 0)).toBe('down');
  });

  // --- auth ---

  it('returns "degraded" for auth regardless of uptime', () => {
    expect(probeClassToStatus('auth', 100)).toBe('degraded');
    expect(probeClassToStatus('auth', 99)).toBe('degraded');
    expect(probeClassToStatus('auth', 50)).toBe('degraded');
    expect(probeClassToStatus('auth', 0)).toBe('degraded');
  });

  // --- broken ---

  it('returns "down" for broken regardless of uptime', () => {
    expect(probeClassToStatus('broken', 100)).toBe('down');
    expect(probeClassToStatus('broken', 50)).toBe('down');
    expect(probeClassToStatus('broken', 0)).toBe('down');
  });

  // --- down ---

  it('returns "down" for down class regardless of uptime', () => {
    expect(probeClassToStatus('down', 100)).toBe('down');
    expect(probeClassToStatus('down', 50)).toBe('down');
    expect(probeClassToStatus('down', 0)).toBe('down');
  });

  // --- edge cases ---

  it('handles boundary at 90% uptime for serving', () => {
    // 90% → degraded (not down)
    expect(probeClassToStatus('serving', 90)).toBe('degraded');
    // 89.99 → down (below 90 threshold)
    expect(probeClassToStatus('serving', 89.99)).toBe('down');
  });

  it('handles boundary at 99% uptime for serving', () => {
    // 99% → healthy
    expect(probeClassToStatus('serving', 99)).toBe('healthy');
    // 98.99 → degraded
    expect(probeClassToStatus('serving', 98.99)).toBe('degraded');
  });
});
