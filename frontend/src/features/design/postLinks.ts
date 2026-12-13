// The canonical reference never contains a developer's LAN address, tokens or post text.
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const native = new RegExp(
  '^(?:oceanproject://|exps?://[^/?#]+/--/)post/(' + uuid + ')/?(?:[?#].*)?$',
  'i',
);
const web = new RegExp('^https?://[^?#]+[?]post=(' + uuid + ')(?:[&#].*)?$', 'i');
const citation = new RegExp('\\n\\noceanproject://post/(' + uuid + ')$', 'i');

export function linkedPost(url?: string | null) {
  if (!url) return;
  return (native.exec(url) ?? web.exec(url))?.[1].toLowerCase();
}

export function postLink(id: string, options: { webPage?: string; expoHost?: string } = {}) {
  if (options.webPage) return options.webPage.split(/[?#]/, 1)[0] + '?post=' + id;
  if (options.expoHost && /^[a-z0-9.\-\[\]:]+$/i.test(options.expoHost)) {
    return 'exp://' + options.expoHost + '/--/post/' + id;
  }
  return 'oceanproject://post/' + id;
}

export function citedPost(body: string) {
  const match = citation.exec(body);
  return match
    ? { text: body.slice(0, match.index), original: match[1].toLowerCase() }
    : { text: body, original: undefined };
}

export function withCitation(text: string, original?: string) {
  return original ? text.trim() + '\n\n' + postLink(original) : text;
}
