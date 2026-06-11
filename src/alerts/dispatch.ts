import type { AlertLocation, AlertRecord, Contact } from '../lib/types'

export function getCurrentLocation(timeoutMs = 12000): Promise<AlertLocation | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(null)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30000 },
    )
  })
}

export const mapsUrl = (loc: AlertLocation) =>
  `https://www.google.com/maps?q=${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}`

export function describeTrigger(alert: AlertRecord): string {
  switch (alert.trigger.kind) {
    case 'phrase':
      return `Distress phrase detected: "${alert.trigger.phrase}"`
    case 'sound':
      return `${alert.trigger.label} detected (${Math.round(alert.trigger.confidence * 100)}% confidence)`
    case 'manual':
      return 'SOS triggered manually'
  }
}

export function buildAlertMessage(alert: AlertRecord, userEmail?: string): string {
  const lines = [
    '🚨 MyGuardian emergency alert',
    describeTrigger(alert),
    `Time: ${new Date(alert.createdAt).toLocaleString()}`,
    alert.location
      ? `Location: ${mapsUrl(alert.location)} (±${Math.round(alert.location.accuracy)}m)`
      : 'Location: unavailable',
  ]
  if (userEmail) lines.push(`From: ${userEmail}`)
  lines.push('Please check on me now.')
  return lines.join('\n')
}

/**
 * Push the alert to a user-configured webhook (Twilio Function, Zapier, IFTTT,
 * a self-hosted relay, …) which fans out to the trusted circle's phones.
 * Returns true when the webhook accepted it.
 */
export async function postToWebhook(
  webhookUrl: string,
  alert: AlertRecord,
  contacts: Contact[],
): Promise<boolean> {
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app: 'myguardian',
        message: buildAlertMessage(alert),
        trigger: alert.trigger,
        createdAt: alert.createdAt,
        location: alert.location,
        contacts: contacts.map((c) => ({ name: c.name, phone: c.phone, email: c.email })),
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

/** Prefilled sms: deep link for one-tap manual sending to a contact. */
export function smsLink(contact: Contact, body: string): string {
  // iOS uses '&body', Android '?body'; '?&' is the most compatible compromise
  // but modern platforms accept '?body=' — use that.
  return `sms:${encodeURIComponent(contact.phone)}?body=${encodeURIComponent(body)}`
}
