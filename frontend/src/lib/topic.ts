/**
 * The topic a link asks a documentation page to open on: `?topic=<id>` in the address, when it names one of the page's
 * topics (the Introduction links straight to the two methods this product proposes). Read from the address once, when the
 * page mounts; outside a browser, or for an id the page does not have, the page opens on its first topic.
 */

export const TOPIC_PARAM = 'topic';

export function topicFromUrl(ids: readonly string[], search?: string): string | undefined {
  const query = search ?? (typeof window === 'undefined' ? '' : window.location.search);
  const id = new URLSearchParams(query).get(TOPIC_PARAM);
  return id !== null && ids.includes(id) ? id : undefined;
}

/** The path of a page opened on one of its topics. */
export const topicPath = (page: string, id: string): string => `${page}?${TOPIC_PARAM}=${encodeURIComponent(id)}`;
