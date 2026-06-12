const VISITOR_ID_KEY = 'dzx_visitor_id';

function generateRandomString(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function getVisitorId() {
  if (typeof window === 'undefined') return '';

  let visitorId = localStorage.getItem(VISITOR_ID_KEY);

  if (!visitorId) {
    const randomStr = generateRandomString(8);
    const timestamp = Date.now().toString().slice(-6);
    visitorId = `visitor_${randomStr}${timestamp}`;
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
  }

  return visitorId;
}

export function resetVisitorId() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(VISITOR_ID_KEY);
}
