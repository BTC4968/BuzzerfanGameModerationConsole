/**
 * Union of scopes required across Facebook + Instagram on a single Meta app.
 *
 * Both `FacebookProvider` and `InstagramProvider` request this full set in
 * their authorization URL so a single user-facing Connect on either platform
 * grants the token needed to publish on both. Once exchanged, the token is
 * persisted under both `FACEBOOK` and `INSTAGRAM` keys by the coordinator.
 *
 * Without this, authorizing one platform with a narrower scope set would
 * invalidate the previously-issued token from the other platform — Meta
 * treats the newer authorization as a replacement.
 */
export const META_SCOPES: readonly string[] = [
  'public_profile',
  'pages_show_list',
  'pages_manage_posts',
  'pages_read_engagement',
  'instagram_basic',
  'instagram_content_publish',
];
