import { describe, expect, it } from 'vitest';
import {
  citedPost,
  groupLink,
  linkedGroup,
  linkedPost,
  postLink,
  withCitation,
} from '../src/features/design/postLinks';

const id = 'bc6ab9f1-9bca-474e-8fa0-71ac470b8ef8';
describe('BlueCitizen post references', () => {
  it('opens the same post from an installed app, Expo Go on Wi-Fi and the browser', () => {
    const app = postLink(id);
    const expo = postLink(id, { expoHost: '192.168.0.8:8081' });
    const browser = postLink(id, {
      webPage: 'https://example.org/?frame=666-3592#access_token=private',
    });
    expect(app).toBe('oceanproject://post/' + id);
    expect(expo).toBe('exp://192.168.0.8:8081/--/post/' + id);
    expect(browser).toBe('https://example.org/?post=' + id);
    for (const url of [app, expo, browser]) expect(linkedPost(url)).toBe(id);
  });

  it('opens the public group preview without leaking the prior page or changing membership', () => {
    const group = 'shoreline-notebook';
    const app = groupLink(group);
    const expo = groupLink(group, { expoHost: '192.168.0.8:8081' });
    const browser = groupLink(group, { webPage: 'https://example.org/?post=' + id + '#token' });
    expect(app).toBe('oceanproject://group/' + group);
    expect(expo).toBe('exp://192.168.0.8:8081/--/group/' + group);
    expect(browser).toBe('https://example.org/?group=' + group);
    for (const url of [app, expo, browser]) {
      expect(linkedGroup(url)).toBe(group);
      expect(linkedPost(url)).toBeUndefined();
    }
    for (const url of [app + '/join', 'oceanproject://group/..', browser + '%20', postLink(id)]) {
      expect(linkedGroup(url)).toBeUndefined();
    }
  });

  it('does not turn arbitrary text or other routes into a post lookup', () => {
    for (const url of [
      'oceanproject://post/bad',
      'oceanproject://post/' + id + '/edit',
      'exp://host:8081/--/frame/101-2769',
      'https://example.org/?post=bad',
      null,
    ]) {
      expect(linkedPost(url)).toBeUndefined();
    }
  });

  it('preserves the live reference through edits without copying the original text or photo', () => {
    const body = withCitation('Đi cùng nhóm nhé!', id);
    expect(citedPost(body)).toEqual({ text: 'Đi cùng nhóm nhé!', original: id });
    expect(citedPost(withCitation('New note', citedPost(body).original)).original).toBe(id);
    expect(citedPost('See https://example.org/').text).toBe('See https://example.org/');
    expect(citedPost(body + ' extra').original).toBeUndefined();
  });
});
