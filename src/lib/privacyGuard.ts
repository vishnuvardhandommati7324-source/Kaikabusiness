const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  oh: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
};

function normalizeNumberWords(text: string): string {
  return text.replace(
    /\b(zero|oh|one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (match) => NUMBER_WORDS[match.toLowerCase()] ?? match
  );
}

function isLikelyCurrencyOrMetric(text: string): boolean {
  return /(?:₹|\brs\.?\b|\binr\b|\bfollowers?\b|\breach\b|\bviews?\b|\bbudget\b|\brate\b)/i.test(
    text
  );
}

function extractPhoneDigitsFromChunk(text: string): string {
  if (isLikelyCurrencyOrMetric(text)) return "";
  const normalized = normalizeNumberWords(text);
  const digits = normalized.replace(/\D/g, "");
  // Only treat as a split phone chunk if it has 2-9 digits and the message is mostly digits/separators
  const nonSpaceChars = normalized.replace(/\s+/g, "");
  if (digits.length >= 2 && digits.length <= 9 && digits.length / Math.max(1, nonSpaceChars.length) >= 0.45) {
    return digits;
  }
  return "";
}

export function detectOffPlatformContact(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. UPI IDs (check before generic @handle)
  const upiRegex =
    /\b[\w.-]+@(okhdfcbank|okaxis|okicici|oksbi|ybl|upi|paytm|ibl|axl|apl|hdfcbank|icici|sbi|kotak)\b/i;
  if (upiRegex.test(trimmed)) {
    return "Privacy Guard: Direct UPI ID sharing is blocked. All payouts settle through Kaika Escrow.";
  }

  // 2. Standard & obfuscated emails (e.g. "name [at] gmail [dot] com")
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
  const obfuscatedEmailRegex =
    /\b[A-Z0-9._%+-]+\s*(?:\[\s*at\s*\]|\(\s*at\s*\)|\bat\b|@)\s*[A-Z0-9.-]+\s*(?:\[\s*dot\s*\]|\(\s*dot\s*\)|\bdot\b|\.)\s*(?:com|in|org|net|co\.in|io|me)\b/i;
  if (emailRegex.test(trimmed) || obfuscatedEmailRegex.test(trimmed)) {
    return "Privacy Guard: Off-platform email sharing is blocked during active negotiation.";
  }

  // 3. Phone numbers (Indian 10-digit, +91, spaced, dashed, dotted, or number-words)
  const normalizedForPhone = normalizeNumberWords(trimmed);
  const formattedPhoneRegex =
    /(?:\+?91[\s.-]?)?[6-9](?:[\s.-]*\d){9}\b/;
  const digitsOnly = normalizedForPhone.replace(/\D/g, "");
  const isTenPlusDigitsPhone =
    !isLikelyCurrencyOrMetric(trimmed) &&
    (digitsOnly.length >= 10 && digitsOnly.length <= 13);

  if (formattedPhoneRegex.test(normalizedForPhone) || isTenPlusDigitsPhone) {
    return "Privacy Guard: Phone number sharing is blocked to keep your collaboration covered by Kaika Escrow.";
  }

  // 4. Social media apps & handles (@username, underscore IDs like vishnu_creates, insta:, ig:, whatsapp, telegram, tg, snapchat, wa.me)
  const socialAppRegex =
    /\b(?:whatsapp|whats\s*app|whtsapp|wa\.me|telegram|t\.me|tg|snapchat|snap\s*id|insta\s*:|ig\s*:|instagram\.com)\b/i;
  const socialHandleRegex = /(?:^|\s)@[a-z0-9._]{3,30}\b/i;
  const underscoreHandleRegex = /(?:^|\s)[a-z0-9._]*_[a-z0-9._]*(?=\s|$)/i;
  if (
    socialAppRegex.test(trimmed) ||
    socialHandleRegex.test(trimmed) ||
    underscoreHandleRegex.test(trimmed)
  ) {
    return "Privacy Guard: Sharing social media handles or messaging app IDs is blocked.";
  }

  // 5. External URLs & links (except kaikabusiness domains)
  const sanitizedForUrl = trimmed.replace(/\b(?:https?:\/\/)?(?:www\.)?kaikabusiness\.(?:com|in)\S*/gi, "");
  const urlRegex =
    /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(?:com|in|org|net|io|co|me|ly|link|app)(?:\/\S*)?\b/i;
  if (urlRegex.test(sanitizedForUrl)) {
    return "Privacy Guard: External links and URLs are blocked in chat.";
  }

  return null;
}

/**
 * Checks both single-message rules AND consecutive split-message phone number attempts
 * (e.g. msg 1: "365", msg 2: "378", msg 3: "2677").
 */
export function detectOffPlatformContactWithHistory(
  currentText: string,
  recentSenderMessages: string[] = []
): string | null {
  const directBlock = detectOffPlatformContact(currentText);
  if (directBlock) return directBlock;

  const currentDigits = extractPhoneDigitsFromChunk(currentText);
  if (!currentDigits) return null;

  let accumulated = currentDigits;
  // Walk backwards through recent consecutive digit-chunk messages from the same sender
  for (let i = recentSenderMessages.length - 1; i >= 0; i -= 1) {
    const chunkDigits = extractPhoneDigitsFromChunk(recentSenderMessages[i] ?? "");
    if (!chunkDigits) break;
    accumulated = chunkDigits + accumulated;
    if (accumulated.length >= 10) {
      return "Privacy Guard: Split phone number sharing across multiple messages is blocked.";
    }
  }

  return null;
}
