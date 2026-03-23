export interface HostEntry {
  id: string;
  ip: string;
  hostname: string;
  comment: string;
  enabled: boolean;
  isCustom: boolean; // True if it's a host entry, false if it's just a comment or empty line
  group?: string;
}

function parseCommentInfo(rawComment: string) {
  let group: string | undefined = undefined;
  let comment = rawComment.trim();
  
  // Remove leading `#` if it exists
  if (comment.startsWith('#')) {
    comment = comment.substring(1).trim();
  }

  const groupMatch = comment.match(/\[Group:\s*(.*?)\]/);
  if (groupMatch) {
    group = groupMatch[1].trim();
    comment = comment.replace(groupMatch[0], '').trim();
    // After removing the group, there might be leading/trailing dashes or hashes
    if (comment.startsWith('-')) comment = comment.substring(1).trim();
  }
  return { group, comment };
}

export function parseHosts(content: string): HostEntry[] {
  const lines = content.split('\n');
  return lines.map((line, index) => {
    const id = `host-${index}-${Date.now()}`; // Add timestamp to reduce id collision

    // Check if it's a disabled entry (custom format: # [OFF] IP Hostname)
    const offMatch = line.match(/^#\s*\[OFF\]\s+([^\s]+)\s+([^\s#]+)(.*)$/);
    if (offMatch) {
      const { group, comment } = parseCommentInfo(offMatch[3]);
      return {
        id,
        ip: offMatch[1],
        hostname: offMatch[2],
        comment,
        enabled: false,
        isCustom: true,
        group
      };
    }

    // Check if it's an enabled entry
    const onMatch = line.match(/^([^\s#]+)\s+([^\s#]+)(.*)$/);
    if (onMatch) {
      const { group, comment } = parseCommentInfo(onMatch[3]);
      return {
        id,
        ip: onMatch[1],
        hostname: onMatch[2],
        comment,
        enabled: true,
        isCustom: true,
        group
      };
    }

    // Otherwise, it's a comment or empty line
    return {
      id,
      ip: '',
      hostname: '',
      comment: line, // Preserve original comment line
      enabled: false,
      isCustom: false
    };
  });
}

export function serializeHosts(entries: HostEntry[]): string {
  return entries.map(entry => {
    if (!entry.isCustom) {
      return entry.comment;
    }
    
    let commentPart = '';
    if (entry.group) {
      commentPart += `[Group: ${entry.group}] `;
    }
    if (entry.comment) {
      commentPart += entry.comment;
    }
    commentPart = commentPart.trim();
    
    const commentStr = commentPart ? ` # ${commentPart}` : '';

    if (entry.enabled) {
      return `${entry.ip} ${entry.hostname}${commentStr}`;
    } else {
      return `# [OFF] ${entry.ip} ${entry.hostname}${commentStr}`;
    }
  }).join('\n');
}
