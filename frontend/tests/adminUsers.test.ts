import { afterEach, describe, expect, it } from 'vitest';
import { setMessageLanguage } from '../src/i18n/messages';
import { displayTitle, filterParams, initialOf, nameOf, roleLabel, roleTone } from '../src/features/design/adminUsersView';

afterEach(() => setMessageLanguage('en'));

describe('admin user helpers', () => {
  it('uses the first letter of the name, then the email, for the letter avatar', () => {
    expect(initialOf({ display_name: 'linh Trần', email: 'linh@ocean.local' })).toBe('L');
    expect(initialOf({ display_name: 'Đức', email: null })).toBe('Đ');
    expect(initialOf({ display_name: '  ', email: 'minh@ocean.local' })).toBe('M');
    expect(initialOf({ display_name: null, email: null })).toBe('?');
  });

  it('labels admin, ctv and every other role as a member', () => {
    expect(roleLabel('admin')).toBe('Admin');
    expect(roleLabel('ctv')).toBe('CTV');
    expect(roleLabel(null)).toBe('Member');
    expect(roleLabel('volunteer')).toBe('Member');
    setMessageLanguage('vi');
    expect(roleLabel(undefined)).toBe('Thành viên');
  });

  it('falls back from the profile name to the email', () => {
    expect(nameOf({ display_name: 'Minh Lê', email: 'minh@ocean.local' })).toBe('Minh Lê');
    expect(nameOf({ display_name: null, email: 'minh@ocean.local' })).toBe('minh@ocean.local');
    setMessageLanguage('vi');
    expect(nameOf({ display_name: null, email: null })).toBe('Người dùng chưa đặt tên');
  });

  it('titles a row by name, else by the email before "@"', () => {
    expect(displayTitle({ display_name: ' Minh Lê ', email: 'minh@ocean.local' })).toEqual({ title: 'Minh Lê', fromEmail: false });
    expect(displayTitle({ display_name: '  ', email: 'minh.le@ocean.local' })).toEqual({ title: 'minh.le', fromEmail: true });
    expect(displayTitle({ display_name: null, email: '@ocean.local' })).toEqual({ title: '@ocean.local', fromEmail: true });
    setMessageLanguage('vi');
    expect(displayTitle({ display_name: null, email: null })).toEqual({ title: 'Người dùng chưa đặt tên', fromEmail: false });
  });

  it('groups the avatar colour by role like roleLabel', () => {
    expect(roleTone('admin')).toBe('admin');
    expect(roleTone('ctv')).toBe('ctv');
    expect(roleTone('volunteer')).toBe('member');
    expect(roleTone(null)).toBe('member');
  });

  it('maps one filter chip to the existing role and status parameters', () => {
    expect(filterParams('all')).toEqual({ role: 'all', status: 'all' });
    expect(filterParams('admin')).toEqual({ role: 'admin', status: 'all' });
    expect(filterParams('ctv')).toEqual({ role: 'ctv', status: 'all' });
    expect(filterParams('member')).toEqual({ role: 'member', status: 'all' });
    expect(filterParams('locked')).toEqual({ role: 'all', status: 'locked' });
  });
});
