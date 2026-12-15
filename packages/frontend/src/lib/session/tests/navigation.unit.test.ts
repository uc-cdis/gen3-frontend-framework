import { leaveApp } from '../navigation';

describe('leaveApp', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '/relative/path',
    'not a url',
    '',
  ])('refuses to navigate to %p', (url) => {
    expect(() => leaveApp(url)).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
