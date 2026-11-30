// ImageKit rejects originals above 25 MP, so the admin requests a resized copy.
// Stored URLs are not changed. Other URLs (Cloudinary, data:, local) pass through.
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|mkv)$/i;

export const adminImage = (
  url: string | null | undefined,
  width = 1280
): string | undefined => {
  if (!url) return undefined;
  if (!url.startsWith("https://ik.imagekit.io/")) return url;

  const [path, query] = url.split("?");
  if (query || path.includes("/tr:") || VIDEO_EXT_RE.test(path)) return url;

  return `${path}?tr=w-${width},c-at_max,q-80,f-auto`;
};
