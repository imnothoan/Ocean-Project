// The canonical reference never contains a developer's LAN address, tokens or post text.
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const citation = new RegExp('\\n\\noceanproject://post/(' + uuid + ')$', 'i');

type LinkOptions = { webPage?: string; expoHost?: string };
function route(kind: 'post' | 'group', identifier: string) {
  const native = new RegExp(
    '^(?:oceanproject://|exps?://[^/?#]+/--/)' + kind + '/(' + identifier + ')/?(?:[?#].*)?$',
    'i',
  );
  const web = new RegExp('^https?://[^?#]+[?]' + kind + '=(' + identifier + ')(?:[&#].*)?$', 'i');
  function read(url?: string | null) {
    if (!url) return;
    return (native.exec(url) ?? web.exec(url))?.[1].toLowerCase();
  }
  function link(id: string, options: LinkOptions = {}) {
    if (options.webPage) return options.webPage.split(/[?#]/, 1)[0] + '?' + kind + '=' + id;
    if (options.expoHost && /^[a-z0-9.\-\[\]:]+$/i.test(options.expoHost)) {
      return 'exp://' + options.expoHost + '/--/' + kind + '/' + id;
    }
    return 'oceanproject://' + kind + '/' + id;
  }
  return { read, link };
}

export const { read: linkedPost, link: postLink } = route('post', uuid);
export const { read: linkedGroup, link: groupLink } = route('group', '[a-z0-9][a-z0-9_-]{0,119}');

export function citedPost(body: string) {
  const match = citation.exec(body);
  return match
    ? { text: body.slice(0, match.index), original: match[1].toLowerCase() }
    : { text: body, original: undefined };
}

export function withCitation(text: string, original?: string) {
  return original ? text.trim() + '\n\n' + postLink(original) : text;
}
