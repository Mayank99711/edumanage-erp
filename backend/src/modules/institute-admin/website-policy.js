export const websitePages = ['Home','About','Academics','Faculty','Admissions','Facilities','Gallery','Contact'];
export function publicImageUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com' && !u.port && !u.username && !u.password && !u.search && !u.hash && /^\/[a-zA-Z0-9_-]+\/image\/upload\/.+/.test(u.pathname) && !u.pathname.includes('/../');
  } catch { return false; }
}
export function websiteContentError(page, content) {
  if (!websitePages.includes(page)) return 'Select a valid website page.';
  if (typeof content !== 'string' || !content.trim() || content.length > 5000) return 'Enter content between 1 and 5000 characters.';
  if (page === 'Gallery' || page === 'Home') {
    const lines = content.trim().split(/\r?\n/).filter(s => s.trim());
    if (lines.length > (page === 'Home' ? 1 : 20) || lines.some(line => {
      const [url, ...caption] = line.split('|');
      return !publicImageUrl(url.trim()) || !caption.join('|').trim() || caption.join('|').length > 200;
    })) return page === 'Home' ? 'Enter one public Cloudinary image URL followed by | and a caption.' : 'Enter up to 20 public Cloudinary image URLs, one per line, followed by | and a caption.';
  }
  return null;
}
export const sectionScope = (instituteId, id) => ({instituteId, id});
