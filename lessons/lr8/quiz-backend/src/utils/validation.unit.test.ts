import { describe, expect, it } from 'vitest';
import { createSessionSchema, githubCallbackSchema, questionSchema } from './validation.js';

describe('validation unit', () => {
  it('accepts valid github callback', () => {
    expect(githubCallbackSchema.parse({ code: 'abc' }).code).toBe('abc');
  });

  it('rejects empty github callback code', () => {
    expect(() => githubCallbackSchema.parse({ code: '' })).toThrow();
  });

  it('uses default questionCount for session create', () => {
    expect(createSessionSchema.parse({}).questionCount).toBe(10);
  });

  it('rejects questionCount out of range', () => {
    expect(() => createSessionSchema.parse({ questionCount: 0 })).toThrow();
    expect(() => createSessionSchema.parse({ questionCount: 101 })).toThrow();
  });

  it('rejects invalid question payload', () => {
    expect(() => questionSchema.parse({ text: '', type: 'essay', categoryId: '' })).toThrow();
  });
});
import { describe, expect, it } from 'vitest';
import { createSessionSchema, githubCallbackSchema } from './validation.js';

describe('validation schemas', () => {
  it('accepts valid github callback payload', () => {
    const parsed = githubCallbackSchema.parse({ code: 'test_code' });
    expect(parsed.code).toBe('test_code');
  });

  it('rejects invalid github callback payload', () => {
    expect(() => githubCallbackSchema.parse({ code: '' })).toThrow();
  });

  it('applies default questionCount for create session', () => {
    const parsed = createSessionSchema.parse({});
    expect(parsed.questionCount).toBe(10);
  });

  it('rejects questionCount below min', () => {
    expect(() => createSessionSchema.parse({ questionCount: 0 })).toThrow();
  });

  it('rejects questionCount above max', () => {
    expect(() => createSessionSchema.parse({ questionCount: 101 })).toThrow();
  });
});
