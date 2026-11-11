/**
 * Bytes of entropy in a QR token (32 random bytes, base64url, no personal data).
 * @public
 */
export const CheckinTokenByteLength = 32;

/**
 * Longest QR token accepted on a scan request (32 bytes are 43 base64url chars).
 * @public
 */
export const CheckinTokenMaxLength = 64;
